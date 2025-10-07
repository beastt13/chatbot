import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '../App';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Badge } from './ui/badge';
import { Progress } from './ui/progress';
import { Separator } from './ui/separator';
import { 
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from './ui/dialog';
import { toast } from 'sonner';
import axios from 'axios';
import { 
  FaPaperPlane, 
  FaUser, 
  FaRobot, 
  FaTrash, 
  FaDownload, 
  FaUpload,
  FaSpinner,
  FaCheckCircle,
  FaTimesCircle,
  FaClock,
  FaFileAlt,
  FaChartLine
} from 'react-icons/fa';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const ChatbotPage = () => {
  const { user } = useAuth();
  const [messages, setMessages] = useState([]);
  const [inputValue, setInputValue] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [currentAgent, setCurrentAgent] = useState('sales');
  const [loanApplication, setLoanApplication] = useState(null);
  const [workflowStep, setWorkflowStep] = useState('sales');
  const messagesEndRef = useRef(null);
  const fileInputRef = useRef(null);

  const agentTypes = {
    sales: { name: 'Sales Agent', color: 'bg-blue-500', description: 'Helps with loan options' },
    verification: { name: 'Verification Agent', color: 'bg-yellow-500', description: 'Verifies documents' },
    underwriting: { name: 'Underwriting Agent', color: 'bg-purple-500', description: 'Assesses loan risk' },
    pdf_generator: { name: 'Document Agent', color: 'bg-green-500', description: 'Generates documents' }
  };

  const workflowSteps = [
    { key: 'sales', name: 'Sales Consultation', icon: <FaUser />, status: 'active' },
    { key: 'verification', name: 'Document Verification', icon: <FaFileAlt />, status: 'pending' },
    { key: 'underwriting', name: 'Risk Assessment', icon: <FaChartLine />, status: 'pending' },
    { key: 'pdf_generation', name: 'Document Generation', icon: <FaDownload />, status: 'pending' }
  ];

  useEffect(() => {
    fetchChatHistory();
    fetchLoanApplication();
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const fetchChatHistory = async () => {
    try {
      const response = await axios.get(`${API}/chat/history`);
      setMessages(response.data);
    } catch (error) {
      console.error('Failed to fetch chat history:', error);
      toast.error('Failed to load chat history');
    }
  };

  const fetchLoanApplication = async () => {
    try {
      const response = await axios.get(`${API}/loan/application`);
      if (response.data) {
        setLoanApplication(response.data);
        setWorkflowStep(response.data.workflow_step);
        setCurrentAgent(response.data.workflow_step);
      }
    } catch (error) {
      console.error('Failed to fetch loan application:', error);
    }
  };

  const sendMessage = async () => {
    if (!inputValue.trim() || isLoading) return;

    const userMessage = {
      id: Date.now().toString(),
      role: 'user',
      content: inputValue.trim(),
      agent_type: currentAgent,
      timestamp: new Date().toISOString()
    };

    setMessages(prev => [...prev, userMessage]);
    setInputValue('');
    setIsLoading(true);

    try {
      const response = await axios.post(`${API}/chat`, {
        message: userMessage.content,
        agent_type: currentAgent
      });

      const aiMessage = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: response.data.message,
        agent_type: response.data.agent_type,
        timestamp: new Date().toISOString()
      };

      setMessages(prev => [...prev, aiMessage]);
      
      // Update workflow step if changed
      if (response.data.workflow_step !== workflowStep) {
        setWorkflowStep(response.data.workflow_step);
        setCurrentAgent(response.data.workflow_step);
      }

      // Update application status
      if (response.data.application_status) {
        await fetchLoanApplication();
        
        if (response.data.application_status === 'approved') {
          toast.success('🎉 Congratulations! Your loan has been approved!');
        } else if (response.data.application_status === 'rejected') {
          toast.error('Sorry, your loan application has been rejected.');
        }
      }

    } catch (error) {
      console.error('Failed to send message:', error);
      toast.error('Failed to send message. Please try again.');
      
      // Remove the user message if API call failed
      setMessages(prev => prev.slice(0, -1));
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const handleFileUpload = async (event) => {
    const file = event.target.files[0];
    if (!file) return;

    const formData = new FormData();
    formData.append('file', file);

    try {
      setIsLoading(true);
      const response = await axios.post(`${API}/upload/document`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      
      toast.success('Document uploaded successfully!');
      
      // Add a system message about the upload
      const uploadMessage = {
        id: Date.now().toString(),
        role: 'assistant',
        content: `📎 Document "${file.name}" has been uploaded and will be reviewed by our verification team.`,
        agent_type: 'verification',
        timestamp: new Date().toISOString()
      };
      
      setMessages(prev => [...prev, uploadMessage]);
      
    } catch (error) {
      console.error('Failed to upload file:', error);
      toast.error('Failed to upload document. Please try again.');
    } finally {
      setIsLoading(false);
      event.target.value = '';
    }
  };

  const clearChat = () => {
    setMessages([]);
    toast.success('Chat cleared');
  };

  const getProgressPercentage = () => {
    const stepIndex = workflowSteps.findIndex(step => step.key === workflowStep);
    return ((stepIndex + 1) / workflowSteps.length) * 100;
  };

  const getStepStatus = (stepKey) => {
    const currentIndex = workflowSteps.findIndex(step => step.key === workflowStep);
    const stepIndex = workflowSteps.findIndex(step => step.key === stepKey);
    
    if (stepIndex < currentIndex) return 'completed';
    if (stepIndex === currentIndex) return 'active';
    return 'pending';
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50 dark:from-slate-900 dark:to-slate-800 pt-16">
      <div className="max-w-7xl mx-auto p-4 h-[calc(100vh-4rem)]">
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 h-full">
          
          {/* Main Chat Area */}
          <div className="lg:col-span-3 flex flex-col h-full">
            <Card className="flex-1 flex flex-col shadow-xl bg-white/80 dark:bg-slate-900/80 backdrop-blur-lg">
              <CardHeader className="pb-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <div className={`w-3 h-3 rounded-full ${agentTypes[currentAgent]?.color || 'bg-gray-500'}`}></div>
                    <CardTitle className="text-lg text-slate-900 dark:text-white">
                      Chat with {agentTypes[currentAgent]?.name || 'AI Assistant'}
                    </CardTitle>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Dialog>
                      <DialogTrigger asChild>
                        <Button variant="outline" size="sm" data-testid="upload-document-button">
                          <FaUpload className="h-4 w-4 mr-1" />
                          Upload
                        </Button>
                      </DialogTrigger>
                      <DialogContent>
                        <DialogHeader>
                          <DialogTitle>Upload Document</DialogTitle>
                        </DialogHeader>
                        <div className="space-y-4">
                          <p className="text-sm text-slate-600 dark:text-slate-400">
                            Upload salary slips, KYC documents, or other supporting files.
                          </p>
                          <input
                            ref={fileInputRef}
                            type="file"
                            onChange={handleFileUpload}
                            className="block w-full text-sm text-slate-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-emerald-50 file:text-emerald-700 hover:file:bg-emerald-100"
                            accept=".pdf,.jpg,.jpeg,.png,.doc,.docx"
                            data-testid="file-input"
                          />
                        </div>
                      </DialogContent>
                    </Dialog>
                    
                    <Button 
                      variant="outline" 
                      size="sm" 
                      onClick={clearChat}
                      data-testid="clear-chat-button"
                    >
                      <FaTrash className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
                <p className="text-sm text-slate-600 dark:text-slate-400">
                  {agentTypes[currentAgent]?.description || 'AI-powered loan assistant'}
                </p>
              </CardHeader>
              
              <CardContent className="flex-1 flex flex-col p-0">
                {/* Messages Container */}
                <div className="flex-1 overflow-y-auto p-4 space-y-4" data-testid="chat-messages-container">
                  <AnimatePresence>
                    {messages.length === 0 ? (
                      <div className="flex items-center justify-center h-full">
                        <div className="text-center">
                          <FaRobot className="mx-auto h-12 w-12 text-slate-400 mb-4" />
                          <p className="text-slate-600 dark:text-slate-400">
                            Welcome to LoanAI! I'm here to help you with your loan application.
                            Let's start by understanding your requirements.
                          </p>
                        </div>
                      </div>
                    ) : (
                      messages.map((message) => (
                        <motion.div
                          key={message.id}
                          initial={{ opacity: 0, y: 20 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -20 }}
                          className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
                        >
                          <div className={`max-w-xs lg:max-w-md xl:max-w-lg ${
                            message.role === 'user' 
                              ? 'bg-gradient-to-r from-emerald-600 to-blue-600 text-white' 
                              : 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700'
                          } rounded-lg px-4 py-3 shadow-md`}>
                            <div className="flex items-start space-x-2">
                              <div className="flex-shrink-0">
                                {message.role === 'user' ? (
                                  <FaUser className="h-4 w-4 mt-0.5" />
                                ) : (
                                  <FaRobot className="h-4 w-4 mt-0.5 text-emerald-600" />
                                )}
                              </div>
                              <div className="flex-1">
                                {message.agent_type && message.role === 'assistant' && (
                                  <Badge 
                                    variant="secondary" 
                                    className={`mb-2 text-xs ${agentTypes[message.agent_type]?.color} text-white`}
                                  >
                                    {agentTypes[message.agent_type]?.name}
                                  </Badge>
                                )}
                                <p className="text-sm whitespace-pre-wrap">{message.content}</p>
                                <p className="text-xs opacity-70 mt-1">
                                  {new Date(message.timestamp).toLocaleTimeString()}
                                </p>
                              </div>
                            </div>
                          </div>
                        </motion.div>
                      ))
                    )}
                  </AnimatePresence>
                  
                  {/* Loading indicator */}
                  {isLoading && (
                    <motion.div
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="flex justify-start"
                    >
                      <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-4 py-3 shadow-md">
                        <div className="flex items-center space-x-2">
                          <FaSpinner className="h-4 w-4 animate-spin text-emerald-600" />
                          <span className="text-sm text-slate-600 dark:text-slate-400">
                            {agentTypes[currentAgent]?.name} is typing...
                          </span>
                        </div>
                      </div>
                    </motion.div>
                  )}
                  
                  <div ref={messagesEndRef} />
                </div>

                {/* Input Area */}
                <div className="border-t border-slate-200 dark:border-slate-700 p-4">
                  <div className="flex items-center space-x-2">
                    <Input
                      value={inputValue}
                      onChange={(e) => setInputValue(e.target.value)}
                      onKeyPress={handleKeyPress}
                      placeholder={`Type your message to ${agentTypes[currentAgent]?.name}...`}
                      className="flex-1"
                      disabled={isLoading}
                      data-testid="chat-input"
                    />
                    <Button 
                      onClick={sendMessage}
                      disabled={isLoading || !inputValue.trim()}
                      className="bg-gradient-to-r from-emerald-600 to-blue-600 hover:from-emerald-700 hover:to-blue-700"
                      data-testid="send-message-button"
                    >
                      <FaPaperPlane className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Workflow Sidebar */}
          <div className="lg:col-span-1 space-y-6">
            {/* Workflow Progress */}
            <Card className="shadow-xl bg-white/80 dark:bg-slate-900/80 backdrop-blur-lg">
              <CardHeader className="pb-4">
                <CardTitle className="text-lg text-slate-900 dark:text-white">
                  Application Progress
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-slate-600 dark:text-slate-400">Progress</span>
                    <span className="font-medium">{Math.round(getProgressPercentage())}%</span>
                  </div>
                  <Progress value={getProgressPercentage()} className="h-2" />
                </div>
                
                <Separator />
                
                <div className="space-y-3">
                  {workflowSteps.map((step, index) => {
                    const status = getStepStatus(step.key);
                    return (
                      <div key={step.key} className="flex items-center space-x-3">
                        <div className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center ${
                          status === 'completed' 
                            ? 'bg-green-100 text-green-600' 
                            : status === 'active'
                            ? 'bg-blue-100 text-blue-600'
                            : 'bg-slate-100 text-slate-400 dark:bg-slate-800 dark:text-slate-500'
                        }`}>
                          {status === 'completed' ? (
                            <FaCheckCircle className="h-4 w-4" />
                          ) : status === 'active' ? (
                            <FaClock className="h-4 w-4" />
                          ) : (
                            step.icon
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className={`text-sm font-medium ${
                            status === 'active' 
                              ? 'text-slate-900 dark:text-white' 
                              : 'text-slate-600 dark:text-slate-400'
                          }`}>
                            {step.name}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>

            {/* Application Status */}
            {loanApplication && (
              <Card className="shadow-xl bg-white/80 dark:bg-slate-900/80 backdrop-blur-lg">
                <CardHeader className="pb-4">
                  <CardTitle className="text-lg text-slate-900 dark:text-white">
                    Application Status
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-slate-600 dark:text-slate-400">Status:</span>
                    <Badge 
                      variant={
                        loanApplication.status === 'approved' ? 'default' :
                        loanApplication.status === 'rejected' ? 'destructive' : 'secondary'
                      }
                      data-testid="application-status-badge"
                    >
                      {loanApplication.status.charAt(0).toUpperCase() + loanApplication.status.slice(1)}
                    </Badge>
                  </div>
                  
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-slate-600 dark:text-slate-400">Application ID:</span>
                    <span className="text-sm font-mono text-slate-900 dark:text-white">
                      {loanApplication.id.slice(-8).toUpperCase()}
                    </span>
                  </div>
                  
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-slate-600 dark:text-slate-400">Created:</span>
                    <span className="text-sm text-slate-900 dark:text-white">
                      {new Date(loanApplication.created_at).toLocaleDateString()}
                    </span>
                  </div>

                  {loanApplication.status === 'approved' && (
                    <Button 
                      className="w-full mt-4 bg-green-600 hover:bg-green-700"
                      data-testid="download-sanction-letter"
                    >
                      <FaDownload className="h-4 w-4 mr-2" />
                      Download Sanction Letter
                    </Button>
                  )}
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ChatbotPage;