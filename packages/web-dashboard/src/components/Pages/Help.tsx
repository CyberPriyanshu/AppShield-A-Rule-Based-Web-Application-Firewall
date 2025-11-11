import { useState, useEffect } from 'react';
import { 
  HelpCircle, 
  Book, 
  Mail, 
  MessageSquare, 
  Users, 
  ExternalLink,
  ChevronDown,
  ChevronUp,
  FileText,
  Lightbulb,
  Shield,
  CheckCircle,
  AlertCircle,
  Activity,
  Clock,
  TrendingUp,
  TrendingDown,
  Minus
} from 'lucide-react';
import { wafApiService, WafStats, WafEvent } from '../../services/waf-api-service';

export function Help() {
  const [expandedFAQ, setExpandedFAQ] = useState<number | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    subject: '',
    message: ''
  });
  const [formSubmitted, setFormSubmitted] = useState(false);
  
  // Real-time WAF data
  const [wafStats, setWafStats] = useState<WafStats>({
    totalBlocked: 0,
    last24Hours: 0,
    topRules: []
  });
  const [recentEvents, setRecentEvents] = useState<WafEvent[]>([]);
  const [systemHealth, setSystemHealth] = useState<string>('operational');
  const [activeRulesCount, setActiveRulesCount] = useState<number>(0);
  const [lastUpdateTime, setLastUpdateTime] = useState<string>('');
  const [attackTrend, setAttackTrend] = useState<'up' | 'down' | 'stable'>('stable');

  // Fetch real-time data from WAF
  useEffect(() => {
    console.log('🔌 Help Section: Connecting to WAF API service...');
    let mounted = true;
    let healthInterval: NodeJS.Timeout;
    let stopPolling: (() => void) | null = null;
    
    const fetchRealTimeData = async () => {
      if (!mounted) return;
      
      try {
        // Check health
        const health = await wafApiService.getHealth();
        if (health && mounted) {
          setSystemHealth(health.status === 'healthy' ? 'operational' : 'degraded');
        }
      } catch (error) {
        console.error('Error fetching health:', error);
        if (mounted) {
          setSystemHealth('error');
        }
      }
    };

    // Fetch rules count once
    const fetchRules = async () => {
      try {
        const rules = await wafApiService.getRules();
        if (mounted) {
          const activeRules = rules.filter(r => r.enabled).length;
          setActiveRulesCount(activeRules);
          console.log('✅ Help Section: Active rules loaded:', activeRules);
        }
      } catch (error) {
        console.error('Error fetching rules:', error);
      }
    };

    // Initial fetch
    fetchRealTimeData();
    fetchRules();

    // Start real-time polling (same as Dashboard)
    stopPolling = wafApiService.startPolling(
      // On stats update
      (wafStats: WafStats) => {
        if (!mounted) return;
        console.log('📊 Help Section: Stats update from WAF:', wafStats);
        setWafStats(prevStats => {
          // Calculate trend
          if (prevStats.last24Hours < wafStats.last24Hours) {
            setAttackTrend('up');
          } else if (prevStats.last24Hours > wafStats.last24Hours) {
            setAttackTrend('down');
          } else {
            setAttackTrend('stable');
          }
          return wafStats;
        });
        setLastUpdateTime(new Date().toLocaleTimeString());
      },
      // On events update
      (events: WafEvent[]) => {
        if (!mounted) return;
        console.log('🚨 Help Section: Events update from WAF:', events.length, 'events');
        setRecentEvents(events.slice(0, 5));
      },
      5000 // Poll every 5 seconds (same as Dashboard)
    );

    // Health check interval (less frequent than polling)
    healthInterval = setInterval(fetchRealTimeData, 15000);

    // Cleanup on unmount
    return () => {
      console.log('🔌 Help Section: Disconnecting from WAF API service...');
      mounted = false;
      if (healthInterval) {
        clearInterval(healthInterval);
      }
      if (stopPolling) {
        stopPolling();
      }
    };
  }, []);

  const toggleFAQ = (index: number) => {
    setExpandedFAQ(expandedFAQ === index ? null : index);
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    // Save support ticket to localStorage
    const tickets = JSON.parse(localStorage.getItem('appshield_support_tickets') || '[]');
    const newTicket = {
      id: Date.now(),
      ...formData,
      status: 'open',
      priority: 'medium',
      createdAt: new Date().toISOString(),
      userId: JSON.parse(localStorage.getItem('appshield_user') || '{}').email || 'anonymous'
    };
    
    tickets.push(newTicket);
    localStorage.setItem('appshield_support_tickets', JSON.stringify(tickets));
    
    console.log('Support ticket created:', newTicket);
    setFormSubmitted(true);
    
    // Reset form after 3 seconds
    setTimeout(() => {
      setFormSubmitted(false);
      setFormData({
        name: '',
        email: '',
        subject: '',
        message: ''
      });
    }, 3000);
  };

  const openExternalLink = (section: string) => {
    console.log(`Opening section: ${section}`);
    // Open section pages in new tab
    const sectionUrls: Record<string, string> = {
      'documentation': '/tutorials/documentation.html',
      'contact-support': '#contact-support',
      'community-forum': '/tutorials/community-forum.html',
      'api-documentation': '/tutorials/api-documentation.html'
    };
    
    const url = sectionUrls[section];
    if (url && url.startsWith('/')) {
      // Open in new tab for HTML pages
      window.open(url, '_blank', 'noopener,noreferrer');
    } else {
      // Scroll to section for internal anchors
      setTimeout(() => {
        const element = document.getElementById(section);
        if (element) {
          element.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }, 100);
    }
  };

  const startTutorial = (tutorialName: string) => {
    console.log(`Starting tutorial: ${tutorialName}`);
    // Map tutorial names to actual tutorial pages
    const tutorialUrls: Record<string, string> = {
      'Getting Started with AppShield': '/tutorials/getting-started.html',
      'Creating Custom Security Rules': '/tutorials/custom-rules.html',
      'Log Analysis and Threat Hunting': '/tutorials/log-analysis.html',
      'Performance Optimization': '/tutorials/performance-optimization.html'
    };
    
    const url = tutorialUrls[tutorialName];
    if (url) {
      window.open(url, '_blank', 'noopener,noreferrer');
    }
  };

  const faqs = [
    {
      question: 'How does AppShield protect against SQL injection attacks?',
      answer: 'AppShield uses advanced pattern matching and machine learning algorithms to detect SQL injection attempts. It analyzes incoming requests for suspicious SQL keywords, injection patterns, and malicious payloads, blocking them before they reach your application.'
    },
    {
      question: 'What is the difference between blocking and monitoring mode?',
      answer: 'In blocking mode, AppShield actively prevents malicious requests from reaching your application. In monitoring mode, it logs suspicious activities without blocking them, allowing you to analyze threats while maintaining application functionality during testing phases.'
    },
    {
      question: 'How can I whitelist legitimate traffic that gets blocked?',
      answer: 'You can whitelist legitimate traffic by adding IP addresses or IP ranges to the allowed list in Settings > Security. You can also create custom rules to allow specific patterns that are legitimate for your application.'
    },
    {
      question: 'What should I do if my application performance is affected?',
      answer: 'If you notice performance issues, you can adjust the rule strictness, disable verbose logging, or optimize your rules. Check the Settings > General section to fine-tune performance parameters.'
    },
    {
      question: 'How long are security logs retained?',
      answer: 'Log retention period can be configured in Settings > Logging. By default, logs are kept for 30 days. You can extend this up to 1 year or set it to forever based on your compliance requirements.'
    },
    {
      question: 'Can I integrate AppShield with external security tools?',
      answer: 'Yes, AppShield supports integration with various security tools through APIs and webhooks. You can export logs in multiple formats (JSON, CSV, XML) and set up real-time alerts to your SIEM systems.'
    }
  ];

  const tutorials = [
    {
      title: 'Getting Started with AppShield',
      description: 'Learn the basics of setting up and configuring your WAF',
      duration: '15 min',
      level: 'Beginner',
      levelColor: 'bg-green-500'
    },
    {
      title: 'Creating Custom Security Rules',
      description: 'Advanced guide to writing effective security rules',
      duration: '25 min',
      level: 'Intermediate',
      levelColor: 'bg-orange-500'
    },
    {
      title: 'Log Analysis and Threat Hunting',
      description: 'Techniques for analyzing security logs and identifying threats',
      duration: '30 min',
      level: 'Advanced',
      levelColor: 'bg-red-500'
    },
    {
      title: 'Performance Optimization',
      description: 'Best practices for optimizing WAF performance',
      duration: '20 min',
      level: 'Intermediate',
      levelColor: 'bg-orange-500'
    }
  ];

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="text-center space-y-4">
        <div className="w-16 h-16 bg-gradient-to-r from-blue-500 to-purple-600 rounded-2xl flex items-center justify-center mx-auto">
          <HelpCircle className="h-8 w-8 text-white" />
        </div>
        <div>
          <h1 className="text-3xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
            Help & Support
          </h1>
          <p className="text-gray-400 mt-2">
            Find answers, get support, and learn how to make the most of AppShield WAF
          </p>
        </div>
      </div>

      {/* Quick Actions Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="p-6 bg-gradient-to-br from-blue-900/40 to-purple-900/40 backdrop-blur-md rounded-2xl border border-blue-700/30 text-center group hover:border-blue-500/50 transition-all duration-200 hover:shadow-2xl hover:shadow-blue-500/20">
          <div className="w-12 h-12 bg-gradient-to-r from-blue-500 to-purple-600 rounded-xl flex items-center justify-center mx-auto mb-4 group-hover:scale-110 transition-transform shadow-lg">
            <Book className="h-6 w-6 text-white" />
          </div>
          <h3 className="text-sm font-medium text-gray-900 dark:text-white mb-2">Documentation</h3>
          <p className="text-xs text-gray-400 mb-4">Complete guide to configuring and managing AppShield WAF</p>
          <div className="flex flex-col gap-2">
            <button
              onClick={(e) => {
                e.stopPropagation();
                openExternalLink('documentation');
              }}
              className="w-full px-3 py-2 bg-blue-500/20 hover:bg-blue-500/30 border border-blue-500/30 text-blue-400 text-xs rounded-lg transition-all duration-200 flex items-center justify-center space-x-1"
            >
              <Book className="h-3 w-3" />
              <span>View Online</span>
            </button>
            <button
              onClick={(e) => {
                e.stopPropagation();
                const link = document.createElement('a');
                link.href = '/tutorials/documentation.html';
                link.download = 'AppShield-Documentation.html';
                link.click();
              }}
              className="w-full px-3 py-2 bg-purple-500/20 hover:bg-purple-500/30 border border-purple-500/30 text-purple-400 text-xs rounded-lg transition-all duration-200 flex items-center justify-center space-x-1"
            >
              <ExternalLink className="h-3 w-3" />
              <span>Download</span>
            </button>
          </div>
        </div>

        <div className="p-6 bg-gradient-to-br from-green-900/40 to-emerald-900/40 backdrop-blur-md rounded-2xl border border-green-700/30 text-center group hover:border-green-500/50 transition-all duration-200 hover:shadow-2xl hover:shadow-green-500/20">
          <div className="w-12 h-12 bg-gradient-to-r from-green-500 to-green-600 rounded-xl flex items-center justify-center mx-auto mb-4 group-hover:scale-110 transition-transform shadow-lg">
            <MessageSquare className="h-6 w-6 text-white" />
          </div>
          <h3 className="text-sm font-medium text-gray-900 dark:text-white mb-2">Contact Support</h3>
          <p className="text-xs text-gray-400 mb-4">Get help from our technical support team</p>
          <button
            onClick={(e) => {
              e.stopPropagation();
              openExternalLink('contact-support');
            }}
            className="w-full px-3 py-2 bg-green-500/20 hover:bg-green-500/30 border border-green-500/30 text-green-400 text-xs rounded-lg transition-all duration-200 flex items-center justify-center space-x-1"
          >
            <MessageSquare className="h-3 w-3" />
            <span>Get Support</span>
          </button>
        </div>

        <div className="p-6 bg-gradient-to-br from-orange-900/40 to-red-900/40 backdrop-blur-md rounded-2xl border border-orange-700/30 text-center group hover:border-orange-500/50 transition-all duration-200 hover:shadow-2xl hover:shadow-orange-500/20">
          <div className="w-12 h-12 bg-gradient-to-r from-orange-500 to-red-600 rounded-xl flex items-center justify-center mx-auto mb-4 group-hover:scale-110 transition-transform shadow-lg">
            <Users className="h-6 w-6 text-white" />
          </div>
          <h3 className="text-sm font-medium text-gray-900 dark:text-white mb-2">Community Forum</h3>
          <p className="text-xs text-gray-400 mb-4">Join discussions with other AppShield users</p>
          <button
            onClick={(e) => {
              e.stopPropagation();
              openExternalLink('community-forum');
            }}
            className="w-full px-3 py-2 bg-orange-500/20 hover:bg-orange-500/30 border border-orange-500/30 text-orange-400 text-xs rounded-lg transition-all duration-200 flex items-center justify-center space-x-1"
          >
            <Users className="h-3 w-3" />
            <span>Visit Forum</span>
          </button>
        </div>

        <div className="p-6 bg-gradient-to-br from-purple-900/40 to-pink-900/40 backdrop-blur-md rounded-2xl border border-purple-700/30 text-center group hover:border-purple-500/50 transition-all duration-200 hover:shadow-2xl hover:shadow-purple-500/20">
          <div className="w-12 h-12 bg-gradient-to-r from-purple-500 to-pink-600 rounded-xl flex items-center justify-center mx-auto mb-4 group-hover:scale-110 transition-transform shadow-lg">
            <FileText className="h-6 w-6 text-white" />
          </div>
          <h3 className="text-sm font-medium text-gray-900 dark:text-white mb-2">API Documentation</h3>
          <p className="text-xs text-gray-400 mb-4">Integration guides and API references</p>
          <button
            onClick={(e) => {
              e.stopPropagation();
              openExternalLink('api-documentation');
            }}
            className="w-full px-3 py-2 bg-purple-500/20 hover:bg-purple-500/30 border border-purple-500/30 text-purple-400 text-xs rounded-lg transition-all duration-200 flex items-center justify-center space-x-1"
          >
            <FileText className="h-3 w-3" />
            <span>View API Docs</span>
          </button>
        </div>
      </div>

      {/* Real-Time System Status */}
      <div className="bg-white/60 dark:bg-gray-800/30 backdrop-blur-md rounded-2xl border border-gray-200 dark:border-gray-700/30 shadow-lg p-6 mb-6">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center space-x-3">
            <div className="w-8 h-8 bg-gradient-to-r from-green-500 to-green-600 rounded-lg flex items-center justify-center">
              <Activity className="h-4 w-4 text-white animate-pulse" />
            </div>
            <div>
              <h2 className="text-xl font-semibold text-gray-900 dark:text-white">Live System Monitoring</h2>
              <p className="text-xs text-gray-600 dark:text-gray-400">Real-time data updates every 5 seconds</p>
            </div>
          </div>
          <div className="flex items-center space-x-2">
            <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
            <span className="text-xs text-green-400 font-medium">Live</span>
            {lastUpdateTime && (
              <span className="text-xs text-gray-500">• Updated {lastUpdateTime}</span>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <div className="p-6 bg-gradient-to-br from-blue-900/40 to-blue-800/40 backdrop-blur-md rounded-xl border border-blue-700/30 transition-all duration-300 hover:scale-105">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center space-x-2">
                <Activity className="h-4 w-4 text-blue-400" />
                <span className="text-xs font-medium text-gray-600 dark:text-gray-400">System Status</span>
              </div>
              <span className={`px-2 py-1 text-xs font-medium rounded-full transition-all duration-300 ${
                systemHealth === 'operational' ? 'bg-green-500/20 text-green-400 animate-pulse' :
                systemHealth === 'degraded' ? 'bg-yellow-500/20 text-yellow-400' :
                systemHealth === 'checking' ? 'bg-blue-500/20 text-blue-400' :
                'bg-red-500/20 text-red-400'
              }`}>
                {systemHealth === 'operational' ? '✓ Operational' :
                 systemHealth === 'degraded' ? '⚠ Degraded' :
                 systemHealth === 'checking' ? '● Checking' :
                 '✕ Error'}
              </span>
            </div>
            <div className="text-2xl font-bold text-gray-900 dark:text-white">{activeRulesCount}</div>
            <div className="text-xs text-gray-600 dark:text-gray-400">Active Security Rules</div>
          </div>

          <div className="p-6 bg-gradient-to-br from-red-900/40 to-red-800/40 backdrop-blur-md rounded-xl border border-red-700/30 transition-all duration-300 hover:scale-105">
            <div className="flex items-center space-x-2 mb-2">
              <Shield className="h-4 w-4 text-red-400 animate-pulse" />
              <span className="text-xs font-medium text-gray-600 dark:text-gray-400">Threats Blocked</span>
            </div>
            <div className="flex items-baseline space-x-2">
              <div className="text-2xl font-bold text-gray-900 dark:text-white">{wafStats.totalBlocked.toLocaleString()}</div>
              {attackTrend === 'up' && (
                <div className="flex items-center space-x-1 text-red-400">
                  <TrendingUp className="h-4 w-4" />
                  <span className="text-xs">Rising</span>
                </div>
              )}
              {attackTrend === 'down' && (
                <div className="flex items-center space-x-1 text-green-400">
                  <TrendingDown className="h-4 w-4" />
                  <span className="text-xs">Falling</span>
                </div>
              )}
              {attackTrend === 'stable' && (
                <div className="flex items-center space-x-1 text-gray-600 dark:text-gray-400">
                  <Minus className="h-4 w-4" />
                  <span className="text-xs">Stable</span>
                </div>
              )}
            </div>
            <div className="text-xs text-gray-600 dark:text-gray-400">Total Attacks Prevented</div>
          </div>

          <div className="p-6 bg-gradient-to-br from-yellow-900/40 to-yellow-800/40 backdrop-blur-md rounded-xl border border-yellow-700/30 transition-all duration-300 hover:scale-105">
            <div className="flex items-center space-x-2 mb-2">
              <Clock className="h-4 w-4 text-yellow-400" />
              <span className="text-xs font-medium text-gray-600 dark:text-gray-400">Last 24 Hours</span>
            </div>
            <div className="flex items-baseline space-x-2">
              <div className="text-2xl font-bold text-gray-900 dark:text-white">{wafStats.last24Hours.toLocaleString()}</div>
              <div className={`text-xs font-medium ${
                attackTrend === 'up' ? 'text-red-400' :
                attackTrend === 'down' ? 'text-green-400' :
                'text-gray-400'
              }`}>
                {attackTrend === 'up' ? '↑' : attackTrend === 'down' ? '↓' : '→'}
              </div>
            </div>
            <div className="text-xs text-gray-600 dark:text-gray-400">Recent Blocks</div>
          </div>

          <div className="p-6 bg-gradient-to-br from-purple-900/40 to-purple-800/40 backdrop-blur-md rounded-xl border border-purple-700/30 transition-all duration-300 hover:scale-105">
            <div className="flex items-center space-x-2 mb-2">
              <AlertCircle className="h-4 w-4 text-purple-400" />
              <span className="text-xs font-medium text-gray-600 dark:text-gray-400">Top Threat</span>
            </div>
            <div className="text-lg font-bold text-gray-900 dark:text-white truncate">
              {wafStats.topRules[0]?.rule ? wafStats.topRules[0].rule.split('-')[0] : 'None'}
            </div>
            <div className="text-xs text-gray-600 dark:text-gray-400">
              {wafStats.topRules[0]?.count || 0} attempts blocked
            </div>
          </div>
        </div>
      </div>

      {/* Recent Security Events */}
      {recentEvents.length > 0 && (
        <div className="bg-white/60 dark:bg-gray-800/30 backdrop-blur-md rounded-2xl border border-gray-200 dark:border-gray-700/30 shadow-lg p-6">
          <div className="flex items-center space-x-3 mb-4">
            <div className="w-8 h-8 bg-gradient-to-r from-red-500 to-orange-600 rounded-lg flex items-center justify-center">
              <Shield className="h-4 w-4 text-white" />
            </div>
            <div>
              <h2 className="text-xl font-semibold text-gray-900 dark:text-white">Recent Security Events</h2>
              <p className="text-xs text-gray-600 dark:text-gray-400">Latest blocked threats in real-time</p>
            </div>
          </div>
          
          <div className="space-y-2">
            {recentEvents.slice(0, 5).map((event) => (
              <div key={event.id || Math.random()} className="p-3 bg-white/60 dark:bg-gray-900/50 rounded-lg border border-gray-200 dark:border-gray-700/30 shadow">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center space-x-2 mb-1">
                      <span className="px-2 py-0.5 bg-red-500/20 text-red-400 text-xs font-medium rounded">
                        {event.action ? event.action.toUpperCase() : 'BLOCKED'}
                      </span>
                      <span className="text-xs text-gray-600 dark:text-gray-400">{event.src_ip || 'Unknown IP'}</span>
                      <span className="text-xs text-gray-500">→</span>
                      <span className="text-xs text-blue-400">{event.method || 'GET'}</span>
                    </div>
                    <div className="text-xs text-gray-700 dark:text-gray-300 truncate">{event.path || '/unknown'}</div>
                    <div className="text-xs text-gray-600 dark:text-gray-500 mt-1">
                      Rule: {event.matched_rules || 'N/A'} • {event.ts ? new Date(event.ts).toLocaleTimeString() : 'N/A'}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Frequently Asked Questions */}
      <div className="space-y-6">
        <div className="flex items-center space-x-3">
          <div className="w-8 h-8 bg-gradient-to-r from-green-500 to-green-600 rounded-lg flex items-center justify-center">
            <HelpCircle className="h-4 w-4 text-white" />
          </div>
          <div>
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white">Frequently Asked Questions</h2>
            <p className="text-xs text-gray-600 dark:text-gray-400">Common questions about AppShield WAF</p>
          </div>
        </div>

        <div className="space-y-3">
          {faqs.map((faq, index) => (
            <div key={index} className="bg-white/60 dark:bg-gray-800/30 backdrop-blur-md rounded-2xl border border-gray-200 dark:border-gray-700/30 shadow-lg overflow-hidden">
              <button
                onClick={() => toggleFAQ(index)}
                className="w-full px-6 py-4 text-left flex items-center justify-between hover:bg-gray-100/50 dark:hover:bg-gray-700/30 transition-colors"
              >
                <span className="text-sm font-medium text-gray-900 dark:text-white">{faq.question}</span>
                {expandedFAQ === index ? (
                  <ChevronUp className="h-4 w-4 text-gray-600 dark:text-gray-400" />
                ) : (
                  <ChevronDown className="h-4 w-4 text-gray-600 dark:text-gray-400" />
                )}
              </button>
              {expandedFAQ === index && (
                <div className="px-6 pb-4">
                  <p className="text-xs text-gray-600 dark:text-gray-400 leading-relaxed">{faq.answer}</p>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Tutorials & Guides */}
      <div id="tutorials" className="space-y-6 scroll-mt-6">
        <div className="flex items-center space-x-3">
          <div className="w-8 h-8 bg-gradient-to-r from-orange-500 to-red-600 rounded-lg flex items-center justify-center">
            <Lightbulb className="h-4 w-4 text-white" />
          </div>
          <div>
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white">Tutorials & Guides</h2>
            <p className="text-xs text-gray-600 dark:text-gray-400">Step-by-step guides to help you succeed</p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {tutorials.map((tutorial, index) => (
            <div key={index} className="p-6 bg-white/60 dark:bg-gray-800/30 backdrop-blur-md rounded-2xl border border-gray-200 dark:border-gray-700/30 shadow-lg hover:bg-gray-700/30 transition-all duration-200">
              <div className="space-y-4">
                <div className="flex items-start justify-between">
                  <h3 className="text-sm font-medium text-gray-900 dark:text-white">{tutorial.title}</h3>
                  <div className="flex items-center space-x-2">
                    <span className="text-xs text-gray-600 dark:text-gray-400">{tutorial.duration}</span>
                    <span className={`px-2 py-1 ${tutorial.levelColor} text-white text-xs rounded-md font-medium`}>
                      {tutorial.level}
                    </span>
                  </div>
                </div>
                <p className="text-xs text-gray-600 dark:text-gray-400">{tutorial.description}</p>
                <div 
                  onClick={() => startTutorial(tutorial.title)}
                  className="flex items-center space-x-1 text-xs text-blue-400 hover:text-blue-300 transition-colors cursor-pointer group"
                >
                  <span>Start Tutorial</span>
                  <ExternalLink className="h-3 w-3 group-hover:translate-x-0.5 transition-transform" />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Contact Support Section */}
      <div id="contact-support" className="scroll-mt-6">
        {/* My Support Tickets */}
        {(() => {
          const tickets = JSON.parse(localStorage.getItem('appshield_support_tickets') || '[]');
          const userEmail = JSON.parse(localStorage.getItem('appshield_user') || '{}').email;
          const userTickets = tickets.filter((t: any) => t.userId === userEmail).slice(0, 3);
          
          if (userTickets.length > 0) {
            return (
              <div className="bg-white/60 dark:bg-gray-800/30 backdrop-blur-md rounded-2xl border border-gray-200 dark:border-gray-700/30 shadow-lg p-6 mb-6">
                <div className="flex items-center space-x-3 mb-4">
                  <div className="w-8 h-8 bg-gradient-to-r from-blue-500 to-purple-600 rounded-lg flex items-center justify-center">
                    <MessageSquare className="h-4 w-4 text-white" />
                  </div>
                  <div>
                    <h2 className="text-xl font-semibold text-gray-900 dark:text-white">My Support Tickets</h2>
                    <p className="text-xs text-gray-600 dark:text-gray-400">Your recent support requests</p>
                  </div>
                </div>
                
                <div className="space-y-3">
                  {userTickets.map((ticket: any) => (
                    <div key={ticket.id} className="p-4 bg-gray-900/50 rounded-lg border border-gray-700/30">
                      <div className="flex items-start justify-between mb-2">
                        <div className="flex-1">
                          <h3 className="text-sm font-medium text-gray-900 dark:text-white">{ticket.subject}</h3>
                          <p className="text-xs text-gray-400 mt-1 line-clamp-2">{ticket.message}</p>
                        </div>
                        <span className={`px-2 py-1 text-xs font-medium rounded-full ${
                          ticket.status === 'open' ? 'bg-yellow-500/20 text-yellow-400' :
                          ticket.status === 'in-progress' ? 'bg-blue-500/20 text-blue-400' :
                          'bg-green-500/20 text-green-400'
                        }`}>
                          {ticket.status === 'open' ? 'Open' :
                           ticket.status === 'in-progress' ? 'In Progress' :
                           'Resolved'}
                        </span>
                      </div>
                      <div className="flex items-center space-x-4 text-xs text-gray-500">
                        <span>Ticket #{ticket.id}</span>
                        <span>•</span>
                        <span>{new Date(ticket.createdAt).toLocaleDateString()}</span>
                        <span>•</span>
                        <span className="capitalize">{ticket.priority} Priority</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          }
          return null;
        })()}
      </div>

      {/* Original Contact Support and Support Information sections below */}
      {/* Contact Support and Support Information */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Contact Support */}
        <div className="p-6 bg-white/60 dark:bg-gray-800/30 backdrop-blur-md rounded-2xl border border-gray-200 dark:border-gray-700/30 shadow-lg">
          <div className="flex items-center space-x-3 mb-6">
            <div className="w-8 h-8 bg-gradient-to-r from-purple-500 to-pink-600 rounded-lg flex items-center justify-center">
              <Mail className="h-4 w-4 text-white" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-white">Contact Support</h2>
              <p className="text-xs text-gray-600 dark:text-gray-400">Send us a message and we'll get back to you</p>
            </div>
          </div>

          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-white mb-2">Name</label>
                <input
                  type="text"
                  name="name"
                  value={formData.name}
                  onChange={handleInputChange}
                  placeholder="Your name"
                  className="w-full px-3 py-2 bg-gray-50 dark:bg-gray-700/40 border border-gray-300 dark:border-gray-600/30 rounded-lg text-white text-xs placeholder-gray-500 focus:outline-none focus:border-blue-500 transition-colors"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-white mb-2">Email</label>
                <input
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleInputChange}
                  placeholder="your.email@example.com"
                  className="w-full px-3 py-2 bg-gray-50 dark:bg-gray-700/40 border border-gray-300 dark:border-gray-600/30 rounded-lg text-white text-xs placeholder-gray-500 focus:outline-none focus:border-blue-500 transition-colors"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-white mb-2">Subject</label>
              <input
                type="text"
                name="subject"
                value={formData.subject}
                onChange={handleInputChange}
                placeholder="How can we help?"
                className="w-full px-3 py-2 bg-gray-50 dark:bg-gray-700/40 border border-gray-300 dark:border-gray-600/30 rounded-lg text-white text-xs placeholder-gray-500 focus:outline-none focus:border-blue-500 transition-colors"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-white mb-2">Message</label>
              <textarea
                rows={4}
                name="message"
                value={formData.message}
                onChange={handleInputChange}
                placeholder="Describe your issue or question..."
                className="w-full px-3 py-2 bg-gray-50 dark:bg-gray-700/40 border border-gray-300 dark:border-gray-600/30 rounded-lg text-white text-xs placeholder-gray-500 focus:outline-none focus:border-blue-500 transition-colors resize-none"
              />
            </div>

            {formSubmitted ? (
              <div className="w-full px-4 py-3 bg-green-500/20 border border-green-500/30 text-green-400 text-sm font-medium rounded-xl flex items-center justify-center space-x-2">
                <CheckCircle className="h-4 w-4" />
                <span>Message sent successfully!</span>
              </div>
            ) : (
              <button 
                onClick={handleSubmit}
                className="w-full px-4 py-3 bg-gradient-to-r from-purple-500 to-pink-600 text-white text-sm font-medium rounded-xl hover:from-purple-600 hover:to-pink-700 transition-all duration-200 flex items-center justify-center space-x-2 hover:scale-105 active:scale-95"
              >
                <Mail className="h-4 w-4" />
                <span>Send Message</span>
              </button>
            )}
          </div>
        </div>

        {/* Support Information */}
        <div className="p-6 bg-white/60 dark:bg-gray-800/30 backdrop-blur-md rounded-2xl border border-gray-200 dark:border-gray-700/30 shadow-lg">
          <div className="flex items-center space-x-3 mb-6">
            <div className="w-8 h-8 bg-gradient-to-r from-blue-500 to-blue-600 rounded-lg flex items-center justify-center">
              <Shield className="h-4 w-4 text-white" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-white">Support Information</h2>
              <p className="text-xs text-gray-600 dark:text-gray-400">Ways to get help and support</p>
            </div>
          </div>

          <div className="space-y-6">
            {/* Support Hours */}
            <div className="p-4 bg-green-900/20 backdrop-blur-md rounded-xl border border-green-800/30">
              <h3 className="text-green-400 font-medium text-sm mb-2">Support Hours</h3>
              <div className="space-y-1">
                <p className="text-green-300 text-xs">Monday - Friday: 9:00 AM - 6:00 PM (EST)</p>
                <p className="text-green-300 text-xs">Saturday - Sunday: Emergency support only</p>
              </div>
            </div>

            {/* Response Time */}
            <div className="p-4 bg-blue-900/20 backdrop-blur-md rounded-xl border border-blue-800/30">
              <h3 className="text-blue-400 font-medium text-sm mb-2">Response Time</h3>
              <div className="space-y-1">
                <p className="text-blue-300 text-xs">• Critical issues: Within 2 hours</p>
                <p className="text-blue-300 text-xs">• General inquiries: Within 24 hours</p>
                <p className="text-blue-300 text-xs">• Feature requests: Within 48 hours</p>
              </div>
            </div>

            {/* Emergency Contact */}
            <div className="p-4 bg-red-900/20 backdrop-blur-md rounded-xl border border-red-800/30">
              <h3 className="text-red-400 font-medium text-sm mb-2">Emergency Contact</h3>
              <div className="space-y-1">
                <p className="text-red-300 text-xs">For critical security incidents:</p>
                <p className="text-red-300 text-xs">Email: security@appshield.com</p>
                <p className="text-red-300 text-xs">Phone: +1 (555) 123-4567</p>
              </div>
            </div>

            {/* Additional Resources */}
            <div>
              <h3 className="text-white font-medium text-sm mb-3">Additional Resources</h3>
              <div className="space-y-2">
                <div 
                  onClick={() => openExternalLink('https://kb.appshield.com')}
                  className="flex items-center space-x-2 text-xs text-gray-400 hover:text-white transition-colors cursor-pointer group"
                >
                  <FileText className="h-3 w-3 group-hover:scale-110 transition-transform" />
                  <span>Knowledge Base</span>
                </div>
                <div 
                  onClick={() => openExternalLink('https://status.appshield.com')}
                  className="flex items-center space-x-2 text-xs text-gray-400 hover:text-white transition-colors cursor-pointer group"
                >
                  <Shield className="h-3 w-3 group-hover:scale-110 transition-transform" />
                  <span>System Status</span>
                </div>
                <div 
                  onClick={() => openExternalLink('https://community.appshield.com')}
                  className="flex items-center space-x-2 text-xs text-gray-400 hover:text-white transition-colors cursor-pointer group"
                >
                  <Users className="h-3 w-3 group-hover:scale-110 transition-transform" />
                  <span>Community Forum</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Help;

