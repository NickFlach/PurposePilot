import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";

export function FAQSection() {
  const faqs = [
    {
      question: "How does billing work?",
      answer: "Subscriptions are billed monthly on the date you first subscribed. You can cancel at any time, and your subscription will remain active until the end of your current billing period."
    },
    {
      question: "Can I change my subscription plan?",
      answer: "Yes, you can upgrade or downgrade your subscription at any time. If you upgrade, you'll be charged the prorated difference for the remainder of your billing cycle. If you downgrade, the change will take effect at the start of your next billing cycle."
    },
    {
      question: "Is there a free trial?",
      answer: "We offer a 7-day free trial for new users on the AI Mentor and Premium plans. You can explore all features during this period, and you won't be charged until the trial period ends. You can cancel anytime during the trial."
    },
    {
      question: "How do I cancel my subscription?",
      answer: "You can cancel your subscription at any time from your subscription page. After cancellation, you'll continue to have access to your plan's features until the end of your current billing period."
    },
    {
      question: "What payment methods do you accept?",
      answer: "We accept all major credit and debit cards, including Visa, Mastercard, American Express, and Discover. All payments are processed securely through Stripe."
    },
    {
      question: "Are there any refunds if I'm not satisfied?",
      answer: "We offer a 30-day money-back guarantee for all new subscriptions. If you're not completely satisfied with your subscription within the first 30 days, please contact our support team for a full refund."
    },
    {
      question: "What happens to my data if I cancel?",
      answer: "Your account data, including your journal entries, assessments, and progress tracking, will be retained for 30 days after cancellation. If you reactivate within that period, you'll regain access to all your data. After 30 days, your data will be anonymized and kept for analytical purposes only."
    },
    {
      question: "Are there any discounts for annual subscriptions?",
      answer: "Yes, we offer a 20% discount for annual subscriptions across all plan tiers. Annual billing options will be available soon."
    },
    {
      question: "How does the AI Mentor differ from the Personal Agent?",
      answer: "The AI Mentor focuses on conversation, reflection, and guidance, helping you explore your thoughts and providing insights. The Personal Agent (available in the Premium plan) takes action on your behalf, creating plans, recommending resources, and generating exercises tailored to your needs."
    },
    {
      question: "Is my data private and secure?",
      answer: "Yes, we take data privacy and security seriously. All your conversations with the AI Mentor and Personal Agent are encrypted. We never share or sell your personal data to third parties. You can request a full export or deletion of your data at any time."
    }
  ];

  return (
    <div className="w-full max-w-3xl mx-auto">
      <h2 className="text-2xl font-bold mb-6 text-center">Frequently Asked Questions</h2>
      <Accordion type="single" collapsible className="w-full">
        {faqs.map((faq, index) => (
          <AccordionItem key={index} value={`item-${index}`}>
            <AccordionTrigger>{faq.question}</AccordionTrigger>
            <AccordionContent>
              <p>{faq.answer}</p>
            </AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>
    </div>
  );
}