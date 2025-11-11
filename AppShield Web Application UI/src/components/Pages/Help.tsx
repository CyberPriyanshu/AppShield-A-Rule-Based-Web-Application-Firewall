import { HelpCircle, Book, Mail, MessageSquare, Shield, Zap, FileText, Users, ExternalLink } from 'lucide-react';
import { Card } from '../ui/card';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Textarea } from '../ui/textarea';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '../ui/accordion';
import { Badge } from '../ui/badge';

const faqs = [
  {
    question: 'How does AppShield protect against SQL injection attacks?',
    answer: 'AppShield uses advanced pattern matching and machine learning algorithms to detect SQL injection attempts. It analyzes incoming requests for suspicious SQL keywords, injection patterns, and malicious payloads, blocking them before they reach your application.',
  },
  {
    question: 'What is the difference between blocking and monitoring mode?',
    answer: 'In blocking mode, AppShield actively prevents malicious requests from reaching your application. In monitoring mode, it logs suspicious activities without blocking them, allowing you to analyze threats while maintaining application functionality during testing phases.',
  },
  {
    question: 'How can I whitelist legitimate traffic that gets blocked?',
    answer: 'You can whitelist legitimate traffic by adding IP addresses or IP ranges to the allowed list in Settings > Security. You can also create custom rules to allow specific patterns that are legitimate for your application.',
  },
  {
    question: 'What should I do if my application performance is affected?',
    answer: 'If you notice performance issues, you can adjust the rule strictness, disable verbose logging, or optimize your rules. Check the Settings > General section to fine-tune performance parameters.',
  },
  {
    question: 'How long are security logs retained?',
    answer: 'Log retention period can be configured in Settings > Logging. By default, logs are kept for 30 days. You can extend this up to 1 year or set it to forever based on your compliance requirements.',
  },
  {
    question: 'Can I integrate AppShield with external security tools?',
    answer: 'Yes, AppShield supports integration with various security tools through APIs and webhooks. You can export logs in multiple formats (JSON, CSV, XML) and set up real-time alerts to your SIEM systems.',
  },
];

const quickActions = [
  {
    title: 'View Documentation',
    description: 'Complete guide to configuring and managing AppShield',
    icon: Book,
    color: 'from-blue-500 to-purple-600',
  },
  {
    title: 'Contact Support',
    description: 'Get help from our technical support team',
    icon: MessageSquare,
    color: 'from-green-500 to-teal-600',
  },
  {
    title: 'Community Forum',
    description: 'Join discussions with other AppShield users',
    icon: Users,
    color: 'from-orange-500 to-red-600',
  },
  {
    title: 'API Documentation',
    description: 'Integration guides and API references',
    icon: FileText,
    color: 'from-purple-500 to-pink-600',
  },
];

const tutorials = [
  {
    title: 'Getting Started with AppShield',
    description: 'Learn the basics of setting up and configuring your WAF',
    duration: '15 min',
    level: 'Beginner',
  },
  {
    title: 'Creating Custom Security Rules',
    description: 'Advanced guide to writing effective security rules',
    duration: '25 min',
    level: 'Intermediate',
  },
  {
    title: 'Log Analysis and Threat Hunting',
    description: 'Techniques for analyzing security logs and identifying threats',
    duration: '30 min',
    level: 'Advanced',
  },
  {
    title: 'Performance Optimization',
    description: 'Best practices for optimizing WAF performance',
    duration: '20 min',
    level: 'Intermediate',
  },
];

export function Help() {
  return (
    <div className="space-y-8 animate-in fade-in-50 duration-500">
      {/* Header */}
      <div className="text-center py-8">
        <div className="inline-flex items-center justify-center w-16 h-16 bg-gradient-to-r from-blue-500 to-purple-600 rounded-2xl mb-4 shadow-2xl">
          <HelpCircle className="h-8 w-8 text-white" />
        </div>
        <h1 className="text-4xl font-bold bg-gradient-to-r from-blue-600 via-purple-600 to-pink-600 bg-clip-text text-transparent mb-4">
          Help & Support
        </h1>
        <p className="text-xl text-gray-600 dark:text-gray-400 max-w-2xl mx-auto">
          Find answers, get support, and learn how to make the most of AppShield WAF
        </p>
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {quickActions.map((action, index) => {
          const Icon = action.icon;
          return (
            <Card key={index} className="bg-white/20 dark:bg-black/20 backdrop-blur-xl border-white/30 dark:border-gray-800/50 p-6 hover:scale-105 transition-all duration-300 hover:shadow-2xl group cursor-pointer">
              <div className="text-center space-y-4">
                <div className={`inline-flex items-center justify-center w-12 h-12 bg-gradient-to-r ${action.color} rounded-xl shadow-lg group-hover:scale-110 transition-transform duration-200`}>
                  <Icon className="h-6 w-6 text-white" />
                </div>
                <div>
                  <h3 className="font-semibold text-gray-900 dark:text-white mb-2 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                    {action.title}
                  </h3>
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    {action.description}
                  </p>
                </div>
                <Button variant="ghost" size="sm" className="w-full hover:bg-white/20 dark:hover:bg-gray-800/50">
                  Learn More
                  <ExternalLink className="h-4 w-4 ml-2" />
                </Button>
              </div>
            </Card>
          );
        })}
      </div>

      {/* FAQ Section */}
      <Card className="bg-white/20 dark:bg-black/20 backdrop-blur-xl border-white/30 dark:border-gray-800/50 p-6">
        <div className="flex items-center space-x-3 mb-6">
          <div className="p-2 bg-gradient-to-r from-green-500 to-teal-600 rounded-lg">
            <HelpCircle className="h-5 w-5 text-white" />
          </div>
          <div>
            <h3 className="text-xl font-semibold">Frequently Asked Questions</h3>
            <p className="text-sm text-gray-600 dark:text-gray-400">Common questions about AppShield WAF</p>
          </div>
        </div>

        <Accordion type="single" collapsible className="space-y-2">
          {faqs.map((faq, index) => (
            <AccordionItem 
              key={index} 
              value={`item-${index}`}
              className="bg-white/10 dark:bg-black/10 backdrop-blur-sm rounded-xl border border-white/20 dark:border-gray-800/30 px-4"
            >
              <AccordionTrigger className="hover:no-underline hover:text-blue-600 dark:hover:text-blue-400 transition-colors">
                {faq.question}
              </AccordionTrigger>
              <AccordionContent className="text-gray-600 dark:text-gray-400 pb-4">
                {faq.answer}
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </Card>

      {/* Tutorials & Guides */}
      <Card className="bg-white/20 dark:bg-black/20 backdrop-blur-xl border-white/30 dark:border-gray-800/50 p-6">
        <div className="flex items-center space-x-3 mb-6">
          <div className="p-2 bg-gradient-to-r from-orange-500 to-red-600 rounded-lg">
            <Book className="h-5 w-5 text-white" />
          </div>
          <div>
            <h3 className="text-xl font-semibold">Tutorials & Guides</h3>
            <p className="text-sm text-gray-600 dark:text-gray-400">Step-by-step guides to help you succeed</p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {tutorials.map((tutorial, index) => (
            <div key={index} className="p-4 bg-white/10 dark:bg-black/10 backdrop-blur-sm rounded-xl border border-white/20 dark:border-gray-800/30 hover:bg-white/20 dark:hover:bg-black/20 transition-all duration-200 cursor-pointer group">
              <div className="flex items-start justify-between mb-3">
                <h4 className="font-medium text-gray-900 dark:text-white group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                  {tutorial.title}
                </h4>
                <div className="flex space-x-2">
                  <Badge variant="outline" className="text-xs">
                    {tutorial.duration}
                  </Badge>
                  <Badge 
                    variant="outline" 
                    className={`text-xs ${
                      tutorial.level === 'Beginner' 
                        ? 'border-green-500/30 text-green-600 dark:text-green-400'
                        : tutorial.level === 'Intermediate'
                          ? 'border-orange-500/30 text-orange-600 dark:text-orange-400'
                          : 'border-red-500/30 text-red-600 dark:text-red-400'
                    }`}
                  >
                    {tutorial.level}
                  </Badge>
                </div>
              </div>
              <p className="text-sm text-gray-600 dark:text-gray-400 mb-3">
                {tutorial.description}
              </p>
              <Button variant="ghost" size="sm" className="w-full hover:bg-white/20 dark:hover:bg-gray-800/50">
                Start Tutorial
                <ExternalLink className="h-3 w-3 ml-2" />
              </Button>
            </div>
          ))}
        </div>
      </Card>

      {/* Contact Support */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Contact Form */}
        <Card className="bg-white/20 dark:bg-black/20 backdrop-blur-xl border-white/30 dark:border-gray-800/50 p-6">
          <div className="flex items-center space-x-3 mb-6">
            <div className="p-2 bg-gradient-to-r from-purple-500 to-pink-600 rounded-lg">
              <Mail className="h-5 w-5 text-white" />
            </div>
            <div>
              <h3 className="text-xl font-semibold">Contact Support</h3>
              <p className="text-sm text-gray-600 dark:text-gray-400">Send us a message and we'll get back to you</p>
            </div>
          </div>

          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">Name</label>
                <Input 
                  placeholder="Your name" 
                  className="bg-white/20 dark:bg-gray-800/30 border-white/30 dark:border-gray-700/50"
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Email</label>
                <Input 
                  type="email" 
                  placeholder="your.email@example.com" 
                  className="bg-white/20 dark:bg-gray-800/30 border-white/30 dark:border-gray-700/50"
                />
              </div>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Subject</label>
              <Input 
                placeholder="How can we help?" 
                className="bg-white/20 dark:bg-gray-800/30 border-white/30 dark:border-gray-700/50"
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Message</label>
              <Textarea 
                placeholder="Describe your issue or question..." 
                className="bg-white/20 dark:bg-gray-800/30 border-white/30 dark:border-gray-700/50 h-32"
              />
            </div>
            <Button className="w-full bg-gradient-to-r from-purple-500 to-pink-600 hover:from-purple-600 hover:to-pink-700 text-white shadow-lg">
              <Mail className="h-4 w-4 mr-2" />
              Send Message
            </Button>
          </div>
        </Card>

        {/* Support Information */}
        <Card className="bg-white/20 dark:bg-black/20 backdrop-blur-xl border-white/30 dark:border-gray-800/50 p-6">
          <div className="flex items-center space-x-3 mb-6">
            <div className="p-2 bg-gradient-to-r from-blue-500 to-cyan-600 rounded-lg">
              <Shield className="h-5 w-5 text-white" />
            </div>
            <div>
              <h3 className="text-xl font-semibold">Support Information</h3>
              <p className="text-sm text-gray-600 dark:text-gray-400">Ways to get help and support</p>
            </div>
          </div>

          <div className="space-y-6">
            {/* Support Hours */}
            <div className="p-4 bg-gradient-to-r from-green-500/10 to-emerald-500/10 backdrop-blur-sm rounded-xl border border-green-500/20">
              <h4 className="font-medium text-green-600 dark:text-green-400 mb-2">Support Hours</h4>
              <p className="text-sm text-green-600/80 dark:text-green-400/80">
                Monday - Friday: 9:00 AM - 6:00 PM (EST)<br />
                Saturday - Sunday: Emergency support only
              </p>
            </div>

            {/* Response Time */}
            <div className="p-4 bg-gradient-to-r from-blue-500/10 to-purple-500/10 backdrop-blur-sm rounded-xl border border-blue-500/20">
              <h4 className="font-medium text-blue-600 dark:text-blue-400 mb-2">Response Time</h4>
              <p className="text-sm text-blue-600/80 dark:text-blue-400/80">
                • Critical issues: Within 2 hours<br />
                • General inquiries: Within 24 hours<br />
                • Feature requests: Within 48 hours
              </p>
            </div>

            {/* Emergency Contact */}
            <div className="p-4 bg-gradient-to-r from-red-500/10 to-orange-500/10 backdrop-blur-sm rounded-xl border border-red-500/20">
              <h4 className="font-medium text-red-600 dark:text-red-400 mb-2">Emergency Contact</h4>
              <p className="text-sm text-red-600/80 dark:text-red-400/80">
                For critical security incidents:<br />
                Email: security@appshield.com<br />
                Phone: +1 (555) 123-4567
              </p>
            </div>

            {/* Additional Resources */}
            <div className="space-y-3">
              <h4 className="font-medium">Additional Resources</h4>
              <div className="space-y-2">
                <Button variant="ghost" className="w-full justify-start hover:bg-white/20 dark:hover:bg-gray-800/50">
                  <Book className="h-4 w-4 mr-2" />
                  Knowledge Base
                </Button>
                <Button variant="ghost" className="w-full justify-start hover:bg-white/20 dark:hover:bg-gray-800/50">
                  <Zap className="h-4 w-4 mr-2" />
                  System Status
                </Button>
                <Button variant="ghost" className="w-full justify-start hover:bg-white/20 dark:hover:bg-gray-800/50">
                  <Users className="h-4 w-4 mr-2" />
                  Community Forum
                </Button>
              </div>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}