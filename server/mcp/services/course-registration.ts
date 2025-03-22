/**
 * CourseRegistrationService
 * 
 * Handles interactions with external learning platforms like Coursera, Udemy, etc.
 * Allows searching, registering, and tracking progress for online courses.
 */

import { logger } from '../../logger';
import { MCPResult } from '../index';
import { storage } from '../../storage';
import { InsertCourse, Course, InsertUserCourseRegistration } from '@shared/schema';
import { courses, userCourseRegistrations } from '@shared/schema';
import { db } from '../../db';
import { eq, and } from 'drizzle-orm';

// API keys for various platforms
const API_KEYS = {
  coursera: process.env.COURSERA_API_KEY || '',
  udemy: process.env.UDEMY_API_KEY || '',
  edx: process.env.EDX_API_KEY || '',
};

// Course platform types
export type CoursePlatform = 'coursera' | 'udemy' | 'edx' | 'youtube' | 'other';

// Course data model
export interface CourseData {
  id: string;
  platform: CoursePlatform;
  title: string;
  description: string;
  instructor: string;
  url: string;
  imageUrl?: string;
  duration?: string;
  level?: 'beginner' | 'intermediate' | 'advanced' | 'all';
  topics?: string[];
  rating?: number;
  price?: string;
  free?: boolean;
  certificate?: boolean;
}

// User course registration data
export interface UserCourseRegistrationData {
  id?: number;
  userId: number;
  courseId: number;
  platform: CoursePlatform;
  externalRegistrationId?: string;
  progress: number;
  completed: boolean;
  registeredAt: Date;
  completedAt?: Date;
  lastActivityAt?: Date;
  metadata?: Record<string, any>;
  certificateUrl?: string;
}

/**
 * Core service for course-related MCP actions
 */
export class CourseRegistrationService {
  constructor() {
    logger('CourseRegistrationService initialized');
  }

  /**
   * Search for courses across platforms
   */
  async searchCourses(
    query: string,
    platform?: CoursePlatform | 'all',
    filters?: Record<string, any>
  ): Promise<MCPResult> {
    try {
      logger(`Searching for courses: "${query}" on ${platform || 'all'} platforms`);
      
      // Platforms to search based on user preference and API availability
      const platformsToSearch: CoursePlatform[] = platform === 'all' 
        ? ['coursera', 'udemy', 'edx'] 
        : [platform as CoursePlatform];
      
      const results: CourseData[] = [];
      
      // Search each platform
      for (const p of platformsToSearch) {
        try {
          const platformResults = await this.searchPlatform(p, query, filters);
          results.push(...platformResults);
        } catch (err: any) {
          logger(`Error searching ${p}: ${err.message}`, 'warn');
          // Continue with other platforms if one fails
        }
      }
      
      return {
        success: true,
        message: `Found ${results.length} courses matching "${query}"`,
        data: results
      };
    } catch (error: any) {
      logger(`Error searching courses: ${error.message}`, 'error');
      return {
        success: false,
        message: 'Failed to search courses',
        error: error.message
      };
    }
  }
  
  /**
   * Get detailed information about a specific course
   */
  async getCourseDetails(
    courseId: string,
    platform: CoursePlatform
  ): Promise<MCPResult> {
    try {
      logger(`Getting course details for ${courseId} on ${platform}`);
      
      // First check if course exists in our database
      const [existingCourse] = await db
        .select()
        .from(courses)
        .where(and(
          eq(courses.externalId, courseId),
          eq(courses.platform, platform)
        ));
      
      if (existingCourse) {
        return {
          success: true,
          message: `Retrieved details for "${existingCourse.title}"`,
          data: this.convertDbCourseToData(existingCourse)
        };
      }
      
      // If not found in database, fetch from external API
      let courseDetails: CourseData | null = null;
      
      // Get course details from the specific platform
      switch (platform) {
        case 'coursera':
          courseDetails = await this.getCourseraDetails(courseId);
          break;
        case 'udemy':
          courseDetails = await this.getUdemyDetails(courseId);
          break;
        case 'edx':
          courseDetails = await this.getEdxDetails(courseId);
          break;
        case 'youtube':
          courseDetails = await this.getYoutubeDetails(courseId);
          break;
        default:
          throw new Error(`Unsupported platform: ${platform}`);
      }
      
      if (!courseDetails) {
        return {
          success: false,
          message: `Course not found: ${courseId} on ${platform}`,
          error: 'COURSE_NOT_FOUND'
        };
      }
      
      // Store course in our database for future reference
      await this.saveCourseToDatabase(courseDetails);
      
      return {
        success: true,
        message: `Retrieved details for "${courseDetails.title}"`,
        data: courseDetails
      };
    } catch (error: any) {
      logger(`Error getting course details: ${error.message}`, 'error');
      return {
        success: false,
        message: 'Failed to get course details',
        error: error.message
      };
    }
  }
  
  /**
   * Register a user for a course on the specified platform
   */
  async registerForCourse(
    userId: number,
    courseId: string,
    platform: CoursePlatform,
    authTokens?: Record<string, string>
  ): Promise<MCPResult> {
    try {
      logger(`Registering user ${userId} for course ${courseId} on ${platform}`);
      
      // Get course details first
      const courseResult = await this.getCourseDetails(courseId, platform);
      if (!courseResult.success) {
        return courseResult;
      }
      
      // Get the course from our database
      const [dbCourse] = await db
        .select()
        .from(courses)
        .where(and(
          eq(courses.externalId, courseId),
          eq(courses.platform, platform)
        ));
      
      if (!dbCourse) {
        return {
          success: false,
          message: 'Course not found in database',
          error: 'COURSE_NOT_FOUND_LOCAL'
        };
      }
      
      // Check if the user is already registered
      const existingRegistration = await this.getUserCourseRegistrationByExtId(userId, courseId, platform);
      
      if (existingRegistration) {
        return {
          success: false,
          message: 'User is already registered for this course',
          error: 'ALREADY_REGISTERED',
          data: existingRegistration
        };
      }
      
      // Validate credentials if needed
      if (this.requiresAuth(platform) && !authTokens?.[platform]) {
        return {
          success: false,
          message: `Authentication required for ${platform}`,
          error: 'AUTH_REQUIRED'
        };
      }
      
      // Perform platform-specific registration
      let platformRegistrationData:any = null;
      let externalRegistrationId:string|undefined = undefined;
      
      switch (platform) {
        case 'coursera':
          platformRegistrationData = await this.registerCourseraCourse(userId, courseId, authTokens?.coursera);
          externalRegistrationId = platformRegistrationData?.enrollmentId;
          break;
        case 'udemy':
          platformRegistrationData = await this.registerUdemyCourse(userId, courseId, authTokens?.udemy);
          externalRegistrationId = platformRegistrationData?.enrollmentId;
          break;
        case 'edx':
          platformRegistrationData = await this.registerEdxCourse(userId, courseId, authTokens?.edx);
          externalRegistrationId = platformRegistrationData?.enrollmentId;
          break;
        case 'youtube':
          // YouTube doesn't require registration, just track it
          platformRegistrationData = { tracked: true };
          externalRegistrationId = `youtube-${userId}-${courseId}-${Date.now()}`;
          break;
        default:
          // For platforms without integration, just track locally
          platformRegistrationData = { tracked: true };
          externalRegistrationId = `other-${userId}-${courseId}-${Date.now()}`;
      }
      
      // Record user registration in database
      const newRegistration: InsertUserCourseRegistration = {
        userId,
        courseId: dbCourse.id,
        platform,
        externalRegistrationId,
        progress: 0,
        completed: false,
        metadata: platformRegistrationData
      };
      
      const [registration] = await db
        .insert(userCourseRegistrations)
        .values(newRegistration)
        .returning();
      
      return {
        success: true,
        message: `Successfully registered for ${dbCourse.title}`,
        data: {
          registration,
          course: dbCourse
        }
      };
    } catch (error: any) {
      logger(`Error registering for course: ${error.message}`, 'error');
      return {
        success: false,
        message: 'Failed to register for course',
        error: error.message
      };
    }
  }
  
  /**
   * Get a user's progress for a specific course
   */
  async getCourseProgress(
    userId: number,
    courseId: string,
    platform: CoursePlatform,
    authTokens?: Record<string, string>
  ): Promise<MCPResult> {
    try {
      logger(`Getting progress for user ${userId}, course ${courseId} on ${platform}`);
      
      // Get the course from our database
      const [dbCourse] = await db
        .select()
        .from(courses)
        .where(and(
          eq(courses.externalId, courseId),
          eq(courses.platform, platform)
        ));
      
      if (!dbCourse) {
        return {
          success: false,
          message: 'Course not found in database',
          error: 'COURSE_NOT_FOUND_LOCAL'
        };
      }
      
      // Check registration
      const registration = await this.getUserCourseRegistrationByExtId(userId, courseId, platform);
      
      if (!registration) {
        return {
          success: false,
          message: 'User is not registered for this course',
          error: 'NOT_REGISTERED'
        };
      }
      
      // Get latest progress from platform if possible
      let progress = registration.progress;
      let platformProgressData = null;
      
      // Try to get real-time progress if we have authentication
      if (this.requiresAuth(platform) && authTokens?.[platform]) {
        switch (platform) {
          case 'coursera':
            platformProgressData = await this.getCourseraProgress(courseId, authTokens.coursera);
            if (platformProgressData && platformProgressData.progress !== undefined) {
              progress = platformProgressData.progress;
            }
            break;
          case 'udemy':
            platformProgressData = await this.getUdemyProgress(courseId, authTokens.udemy);
            if (platformProgressData && platformProgressData.progress !== undefined) {
              progress = platformProgressData.progress;
            }
            break;
          // Add other platforms as needed
        }
        
        // Update stored progress if changed
        if (progress !== registration.progress) {
          await db.update(userCourseRegistrations)
            .set({ 
              progress,
              lastActivityAt: new Date()
            })
            .where(eq(userCourseRegistrations.id, registration.id));
        }
      }
      
      // Check if course is now complete
      if (progress >= 100 && !registration.completed) {
        await db.update(userCourseRegistrations)
          .set({ 
            progress: 100,
            completed: true,
            completedAt: new Date()
          })
          .where(eq(userCourseRegistrations.id, registration.id));
      }
      
      // Get updated registration
      const [updatedRegistration] = await db
        .select()
        .from(userCourseRegistrations)
        .where(eq(userCourseRegistrations.id, registration.id));
      
      return {
        success: true,
        message: `Course progress: ${progress}%`,
        data: {
          course: dbCourse,
          registration: updatedRegistration,
          platformData: platformProgressData
        }
      };
    } catch (error: any) {
      logger(`Error getting course progress: ${error.message}`, 'error');
      return {
        success: false,
        message: 'Failed to get course progress',
        error: error.message
      };
    }
  }
  
  /**
   * Mark a course as complete
   */
  async markCourseComplete(
    userId: number,
    courseId: string,
    platform: CoursePlatform,
    completionData?: any,
    authTokens?: Record<string, string>
  ): Promise<MCPResult> {
    try {
      logger(`Marking course ${courseId} as complete for user ${userId}`);
      
      // Get the course from our database
      const [dbCourse] = await db
        .select()
        .from(courses)
        .where(and(
          eq(courses.externalId, courseId),
          eq(courses.platform, platform)
        ));
      
      if (!dbCourse) {
        return {
          success: false,
          message: 'Course not found in database',
          error: 'COURSE_NOT_FOUND_LOCAL'
        };
      }
      
      // Check registration
      const registration = await this.getUserCourseRegistrationByExtId(userId, courseId, platform);
      
      if (!registration) {
        return {
          success: false,
          message: 'User is not registered for this course',
          error: 'NOT_REGISTERED'
        };
      }
      
      // Update metadata if completion data is provided
      let updatedMetadata = registration.metadata || {};
      if (completionData) {
        updatedMetadata = {
          ...updatedMetadata,
          completion: completionData
        };
      }
      
      // Update in database
      await db.update(userCourseRegistrations)
        .set({ 
          progress: 100,
          completed: true,
          completedAt: new Date(),
          lastActivityAt: new Date(),
          metadata: updatedMetadata,
          certificateUrl: completionData?.certificateUrl
        })
        .where(eq(userCourseRegistrations.id, registration.id));
      
      // Get updated registration
      const [updatedRegistration] = await db
        .select()
        .from(userCourseRegistrations)
        .where(eq(userCourseRegistrations.id, registration.id));
      
      return {
        success: true,
        message: 'Course marked as complete',
        data: {
          course: dbCourse,
          registration: updatedRegistration
        }
      };
    } catch (error: any) {
      logger(`Error marking course complete: ${error.message}`, 'error');
      return {
        success: false,
        message: 'Failed to mark course as complete',
        error: error.message
      };
    }
  }
  
  /**
   * Converts a database course to CourseData format
   */
  private convertDbCourseToData(dbCourse: Course): CourseData {
    return {
      id: dbCourse.externalId,
      platform: dbCourse.platform as CoursePlatform,
      title: dbCourse.title,
      description: dbCourse.description,
      instructor: dbCourse.instructor || 'Unknown Instructor',
      url: dbCourse.url,
      imageUrl: dbCourse.imageUrl || undefined,
      duration: dbCourse.duration || undefined,
      level: dbCourse.level as 'beginner' | 'intermediate' | 'advanced' | 'all' || undefined,
      topics: dbCourse.topics || [],
      rating: dbCourse.rating || undefined,
      price: dbCourse.price || undefined,
      free: dbCourse.free || false,
      certificate: dbCourse.certificate || false
    };
  }
  
  /**
   * Save a course to the database
   */
  private async saveCourseToDatabase(courseData: CourseData): Promise<Course> {
    // Check if course already exists
    const [existingCourse] = await db
      .select()
      .from(courses)
      .where(and(
        eq(courses.externalId, courseData.id),
        eq(courses.platform, courseData.platform)
      ));
    
    if (existingCourse) {
      return existingCourse;
    }
    
    // Insert new course
    const courseToInsert: InsertCourse = {
      externalId: courseData.id,
      platform: courseData.platform,
      title: courseData.title,
      description: courseData.description,
      instructor: courseData.instructor,
      url: courseData.url,
      imageUrl: courseData.imageUrl,
      duration: courseData.duration,
      level: courseData.level,
      topics: courseData.topics || [],
      rating: courseData.rating ? Math.round(courseData.rating * 10) : null, // Store as integer (x10)
      price: courseData.price,
      free: courseData.free || false,
      certificate: courseData.certificate || false,
      metadata: {} // Empty metadata
    };
    
    const [newCourse] = await db
      .insert(courses)
      .values(courseToInsert)
      .returning();
    
    return newCourse;
  }
  
  /*
   * Platform-specific implementation methods
   */
  
  // Search specific platform
  private async searchPlatform(
    platform: CoursePlatform,
    query: string,
    filters?: Record<string, any>
  ): Promise<CourseData[]> {
    // For now, return a simulated response since we don't have real API integrations yet
    logger(`[SIMULATION] Searching ${platform} for "${query}"`);
    
    // In a real implementation, we would connect to the platform's API
    // For example, for Coursera:
    // return this.searchCoursera(query, filters);
    
    // Return simulated response for demonstration
    return this.getSimulatedCourses(platform, query);
  }
  
  // Coursera-specific methods
  private async searchCoursera(query: string, filters?: Record<string, any>): Promise<CourseData[]> {
    // TODO: Implement real Coursera API integration
    logger('Coursera API search simulation');
    return [];
  }
  
  private async getCourseraDetails(courseId: string): Promise<CourseData | null> {
    // TODO: Implement real Coursera API integration
    logger(`[SIMULATION] Getting Coursera details for ${courseId}`);
    
    // Return simulated course for demonstration
    return {
      id: courseId,
      platform: 'coursera',
      title: 'Introduction to AI Ethics',
      description: 'Learn about the ethical implications of artificial intelligence and how to build responsible AI systems.',
      instructor: 'Dr. Emily Chen',
      url: `https://www.coursera.org/learn/${courseId}`,
      imageUrl: 'https://example.com/course-image.jpg',
      duration: '4 weeks',
      level: 'intermediate',
      topics: ['AI', 'Ethics', 'Technology'],
      rating: 4.7,
      price: '$49',
      free: false,
      certificate: true
    };
  }
  
  private async registerCourseraCourse(
    userId: number,
    courseId: string,
    authToken?: string
  ): Promise<any> {
    // TODO: Implement real Coursera API integration
    logger(`[SIMULATION] Registering for Coursera course ${courseId}`);
    
    return {
      enrolled: true,
      enrollmentId: `coursera-${userId}-${courseId}-${Date.now()}`,
      timestamp: new Date().toISOString()
    };
  }
  
  private async getCourseraProgress(
    courseId: string,
    authToken: string
  ): Promise<any> {
    // TODO: Implement real Coursera API integration
    logger(`[SIMULATION] Getting Coursera progress for ${courseId}`);
    
    return {
      progress: Math.floor(Math.random() * 100),
      lastActivity: new Date().toISOString()
    };
  }
  
  // Udemy-specific methods
  private async getUdemyDetails(courseId: string): Promise<CourseData | null> {
    // TODO: Implement real Udemy API integration
    logger(`[SIMULATION] Getting Udemy details for ${courseId}`);
    
    return {
      id: courseId,
      platform: 'udemy',
      title: 'Complete Web Development Bootcamp',
      description: 'Learn web development from scratch with this comprehensive bootcamp covering HTML, CSS, JavaScript, React, and Node.js.',
      instructor: 'Sarah Johnson',
      url: `https://www.udemy.com/course/${courseId}`,
      imageUrl: 'https://example.com/udemy-course.jpg',
      duration: '30 hours',
      level: 'beginner',
      topics: ['Web Development', 'JavaScript', 'React'],
      rating: 4.8,
      price: '$19.99',
      free: false,
      certificate: true
    };
  }
  
  private async registerUdemyCourse(
    userId: number,
    courseId: string,
    authToken?: string
  ): Promise<any> {
    // TODO: Implement real Udemy API integration
    logger(`[SIMULATION] Registering for Udemy course ${courseId}`);
    
    return {
      enrolled: true,
      enrollmentId: `udemy-${userId}-${courseId}-${Date.now()}`,
      timestamp: new Date().toISOString()
    };
  }
  
  private async getUdemyProgress(
    courseId: string,
    authToken: string
  ): Promise<any> {
    // TODO: Implement real Udemy API integration
    logger(`[SIMULATION] Getting Udemy progress for ${courseId}`);
    
    return {
      progress: Math.floor(Math.random() * 100),
      completedLectures: 25,
      totalLectures: 150
    };
  }
  
  // EdX-specific methods
  private async getEdxDetails(courseId: string): Promise<CourseData | null> {
    // TODO: Implement real EdX API integration
    logger(`[SIMULATION] Getting EdX details for ${courseId}`);
    
    return {
      id: courseId,
      platform: 'edx',
      title: 'Data Science for Business',
      description: 'Learn how to apply data science techniques to solve real business problems and drive decision-making.',
      instructor: 'Professor Michael Brown',
      url: `https://www.edx.org/course/${courseId}`,
      duration: '8 weeks',
      level: 'intermediate',
      topics: ['Data Science', 'Business', 'Analytics'],
      rating: 4.6,
      price: '$199',
      free: false,
      certificate: true
    };
  }
  
  private async registerEdxCourse(
    userId: number,
    courseId: string,
    authToken?: string
  ): Promise<any> {
    // TODO: Implement real EdX API integration
    logger(`[SIMULATION] Registering for EdX course ${courseId}`);
    
    return {
      enrolled: true,
      enrollmentId: `edx-${userId}-${courseId}-${Date.now()}`,
      timestamp: new Date().toISOString()
    };
  }
  
  // YouTube-specific methods (limited functionality)
  private async getYoutubeDetails(videoId: string): Promise<CourseData | null> {
    // TODO: Implement YouTube API integration
    logger(`[SIMULATION] Getting YouTube details for ${videoId}`);
    
    return {
      id: videoId,
      platform: 'youtube',
      title: 'Advanced TypeScript Techniques',
      description: 'This tutorial covers advanced TypeScript features and patterns for large-scale applications.',
      instructor: 'TechWithTim',
      url: `https://www.youtube.com/watch?v=${videoId}`,
      duration: '45 minutes',
      level: 'advanced',
      topics: ['TypeScript', 'Programming'],
      free: true,
      certificate: false
    };
  }
  
  /**
   * Get user course registration by external ID
   */
  private async getUserCourseRegistrationByExtId(
    userId: number,
    externalCourseId: string,
    platform: CoursePlatform
  ): Promise<UserCourseRegistrationData | null> {
    try {
      // First get the course ID from our database
      const [dbCourse] = await db
        .select()
        .from(courses)
        .where(and(
          eq(courses.externalId, externalCourseId),
          eq(courses.platform, platform)
        ));
      
      if (!dbCourse) {
        return null;
      }
      
      // Then get the registration
      const [registration] = await db
        .select()
        .from(userCourseRegistrations)
        .where(and(
          eq(userCourseRegistrations.userId, userId),
          eq(userCourseRegistrations.courseId, dbCourse.id)
        ));
      
      return registration || null;
    } catch (error: any) {
      logger(`Error getting user course registration: ${error.message}`, 'error');
      return null;
    }
  }
  
  /*
   * Helper methods
   */
  
  // Check if platform requires authentication
  private requiresAuth(platform: CoursePlatform): boolean {
    return ['coursera', 'udemy', 'edx'].includes(platform);
  }
  
  // Get simulated courses
  private getSimulatedCourses(platform: CoursePlatform, query: string): CourseData[] {
    const courseCount = Math.floor(Math.random() * 5) + 1; // 1-5 courses
    const results: CourseData[] = [];
    
    for (let i = 0; i < courseCount; i++) {
      const id = `${platform}-${Date.now()}-${i}`;
      const title = this.getRelevantTitle(platform, query);
      
      results.push({
        id,
        platform,
        title,
        description: `This is a simulated ${platform} course related to ${query}.`,
        instructor: this.getRandomInstructor(),
        url: `https://www.${platform}.com/course/${id}`,
        level: this.getRandomLevel(),
        topics: [query, ...this.getRelatedTopics(query)],
        rating: 4 + Math.random(), // 4.0-5.0
        price: platform === 'youtube' ? undefined : `$${Math.floor(Math.random() * 100) + 9.99}`,
        free: platform === 'youtube' ? true : Math.random() > 0.7,
        certificate: platform !== 'youtube' && Math.random() > 0.3
      });
    }
    
    return results;
  }
  
  private getRelevantTitle(platform: CoursePlatform, query: string): string {
    const titles: Record<CoursePlatform | 'other', string[]> = {
      coursera: [
        `Introduction to ${query}`,
        `Advanced ${query} Specialization`,
        `${query} for Beginners`,
        `Professional Certificate in ${query}`,
        `${query} Fundamentals`
      ],
      udemy: [
        `Complete ${query} Bootcamp`,
        `${query} Masterclass`,
        `${query}: Zero to Hero`,
        `The Ultimate ${query} Guide`,
        `${query} for Professionals`
      ],
      edx: [
        `${query} Principles and Practice`,
        `Foundations of ${query}`,
        `${query} for Business Professionals`,
        `Advanced Topics in ${query}`,
        `${query}: Theory and Applications`
      ],
      youtube: [
        `${query} Tutorial for Beginners`,
        `Learn ${query} in 30 Minutes`,
        `${query} Crash Course`,
        `${query} Tips and Tricks`,
        `${query} Deep Dive`
      ],
      other: [
        `${query} Essentials`,
        `${query} Workshop`,
        `Introduction to ${query}`,
        `${query} in Practice`,
        `${query} Fundamentals`
      ]
    };
    
    const platformTitles = titles[platform] || titles.other;
    return platformTitles[Math.floor(Math.random() * platformTitles.length)];
  }
  
  private getRandomInstructor(): string {
    const instructors = [
      'Dr. Sarah Johnson',
      'Professor Michael Chen',
      'David Wilson',
      'Emma Rodriguez',
      'James Peterson',
      'Lisa Thompson',
      'Robert Garcia',
      'Jennifer Lewis'
    ];
    
    return instructors[Math.floor(Math.random() * instructors.length)];
  }
  
  private getRandomLevel(): 'beginner' | 'intermediate' | 'advanced' | 'all' {
    const levels: ('beginner' | 'intermediate' | 'advanced' | 'all')[] = [
      'beginner', 'beginner', 'intermediate', 'intermediate', 'advanced', 'all'
    ];
    
    return levels[Math.floor(Math.random() * levels.length)];
  }
  
  private getRelatedTopics(query: string): string[] {
    // This would be better with an AI model to generate relevant topics
    // For now, just return some generic topics
    const allTopics = [
      'Programming', 'Data Science', 'Business', 'Design',
      'Marketing', 'Technology', 'Psychology', 'Leadership',
      'Communication', 'Project Management', 'Software Development'
    ];
    
    // Randomly select 1-3 topics
    const count = Math.floor(Math.random() * 3) + 1;
    const topics: string[] = [];
    
    for (let i = 0; i < count; i++) {
      const topic = allTopics[Math.floor(Math.random() * allTopics.length)];
      if (!topics.includes(topic)) {
        topics.push(topic);
      }
    }
    
    return topics;
  }
}