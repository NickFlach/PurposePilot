import { useState } from "react";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";

interface Option {
  id: string;
  text: string;
}

interface Question {
  id: string;
  text: string;
  type: "single" | "multiple" | "rating";
  options: Option[];
}

interface QuizInterfaceProps {
  questions: Question[];
  answers: Record<string, any>;
  onAnswerChange: (questionId: string, answer: any) => void;
}

export default function QuizInterface({
  questions,
  answers,
  onAnswerChange,
}: QuizInterfaceProps) {
  // Handle single choice selection
  const handleSingleSelect = (questionId: string, value: string) => {
    onAnswerChange(questionId, value);
  };

  // Handle multiple choice selection
  const handleMultipleSelect = (questionId: string, optionId: string, checked: boolean) => {
    // Get current selections or initialize empty array
    const currentSelections = answers[questionId] || [];
    
    // Update selections based on checkbox state
    const updatedSelections = checked
      ? [...currentSelections, optionId]
      : currentSelections.filter((id: string) => id !== optionId);
    
    onAnswerChange(questionId, updatedSelections);
  };

  // Handle rating input
  const handleRatingChange = (questionId: string, optionId: string, value: number) => {
    // Get current ratings or initialize empty object
    const currentRatings = answers[questionId] || {};
    
    // Update the rating for this option
    const updatedRatings = {
      ...currentRatings,
      [optionId]: value,
    };
    
    onAnswerChange(questionId, updatedRatings);
  };

  return (
    <div className="space-y-8">
      {questions.map((question) => (
        <div key={question.id} className="border-b border-gray-200 dark:border-gray-700 pb-6 last:border-0">
          <h3 className="text-lg font-medium mb-4">{question.text}</h3>
          
          {question.type === "single" && (
            <RadioGroup
              value={answers[question.id] || ""}
              onValueChange={(value) => handleSingleSelect(question.id, value)}
              className="space-y-3"
            >
              {question.options.map((option) => (
                <div key={option.id} className="flex items-center space-x-2">
                  <RadioGroupItem value={option.id} id={`${question.id}-${option.id}`} />
                  <Label htmlFor={`${question.id}-${option.id}`} className="cursor-pointer">
                    {option.text}
                  </Label>
                </div>
              ))}
            </RadioGroup>
          )}
          
          {question.type === "multiple" && (
            <div className="space-y-3">
              {question.options.map((option) => {
                const isChecked = Array.isArray(answers[question.id]) && 
                  answers[question.id]?.includes(option.id);
                
                return (
                  <div key={option.id} className="flex items-center space-x-2">
                    <Checkbox
                      id={`${question.id}-${option.id}`}
                      checked={isChecked}
                      onCheckedChange={(checked) => 
                        handleMultipleSelect(question.id, option.id, checked as boolean)
                      }
                    />
                    <Label htmlFor={`${question.id}-${option.id}`} className="cursor-pointer">
                      {option.text}
                    </Label>
                  </div>
                );
              })}
            </div>
          )}
          
          {question.type === "rating" && (
            <div className="space-y-6">
              {question.options.map((option) => {
                const currentValue = answers[question.id]?.[option.id] || 5;
                
                return (
                  <div key={option.id} className="space-y-2">
                    <div className="flex justify-between">
                      <Label>{option.text}</Label>
                      <span className="text-sm font-medium">
                        {currentValue}/10
                      </span>
                    </div>
                    <Slider
                      min={1}
                      max={10}
                      step={1}
                      value={[currentValue]}
                      onValueChange={(value) => handleRatingChange(question.id, option.id, value[0])}
                      className="py-2"
                    />
                    <div className="flex justify-between text-xs text-gray-500 dark:text-gray-400">
                      <span>Needs Development</span>
                      <span>Highly Confident</span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
