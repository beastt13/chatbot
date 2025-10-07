import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useAuth } from '../App';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Avatar, AvatarFallback } from './ui/avatar';
import { Badge } from './ui/badge';
import { Separator } from './ui/separator';
import { 
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from './ui/dialog';
import { toast } from 'sonner';
import axios from 'axios';
import { 
  FaUser, 
  FaEnvelope, 
  FaCalendar, 
  FaEdit,
  FaFileAlt,
  FaCheckCircle,
  FaTimesCircle,
  FaClock,
  FaMoneyBill
} from 'react-icons/fa';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const ProfilePage = () => {
  const { user } = useAuth();
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [loanApplications, setLoanApplications] = useState([]);
  const [editFormData, setEditFormData] = useState({
    name: user?.name || '',
    email: user?.email || ''
  });

  useEffect(() => {
    fetchLoanApplications();
  }, []);

  const fetchLoanApplications = async () => {
    try {
      const response = await axios.get(`${API}/loan/application`);
      if (response.data) {
        setLoanApplications([response.data]); // For demo, showing single application as array
      }
    } catch (error) {
      console.error('Failed to fetch loan applications:', error);
    }
  };

  const handleEditSubmit = (e) => {
    e.preventDefault();
    // In a real app, this would call an API to update user profile
    toast.success('Profile updated successfully!');
    setIsEditModalOpen(false);
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'approved':
        return <FaCheckCircle className="h-4 w-4 text-green-500" />;
      case 'rejected':
        return <FaTimesCircle className="h-4 w-4 text-red-500" />;
      default:
        return <FaClock className="h-4 w-4 text-yellow-500" />;
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'approved':
        return 'bg-green-100 text-green-800 border-green-200';
      case 'rejected':
        return 'bg-red-100 text-red-800 border-red-200';
      default:
        return 'bg-yellow-100 text-yellow-800 border-yellow-200';
    }
  };

  // Mock recent applications data for demo
  const mockApplications = [
    {
      id: 'LA001',
      amount: '₹5,00,000',
      purpose: 'Home Loan',
      status: 'approved',
      date: '2025-01-15',
      workflow_step: 'pdf_generation'
    },
    {
      id: 'LA002',
      amount: '₹2,00,000',
      purpose: 'Personal Loan',
      status: 'pending',
      date: '2025-01-10',
      workflow_step: 'verification'
    },
    {
      id: 'LA003',
      amount: '₹10,00,000',
      purpose: 'Business Loan',
      status: 'rejected',
      date: '2025-01-05',
      workflow_step: 'underwriting'
    }
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50 dark:from-slate-900 dark:to-slate-800 pt-16">
      <div className="max-w-6xl mx-auto p-6">
        
        {/* Profile Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
          className="mb-8"
        >
          <Card className="shadow-xl bg-white/80 dark:bg-slate-900/80 backdrop-blur-lg" data-testid="profile-header-card">
            <CardHeader className="pb-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-6">
                  <Avatar className="h-20 w-20">
                    <AvatarFallback className="bg-gradient-to-r from-emerald-600 to-blue-600 text-white text-2xl font-bold">
                      {user?.name?.charAt(0).toUpperCase() || 'U'}
                    </AvatarFallback>
                  </Avatar>
                  <div>
                    <h1 className="text-3xl font-bold text-slate-900 dark:text-white mb-2">
                      {user?.name || 'User Name'}
                    </h1>
                    <div className="flex items-center space-x-4 text-slate-600 dark:text-slate-400">
                      <div className="flex items-center space-x-2">
                        <FaEnvelope className="h-4 w-4" />
                        <span>{user?.email || 'user@example.com'}</span>
                      </div>
                      <div className="flex items-center space-x-2">
                        <FaCalendar className="h-4 w-4" />
                        <span>Member since {new Date(user?.created_at || Date.now()).toLocaleDateString()}</span>
                      </div>
                    </div>
                  </div>
                </div>
                
                <Dialog open={isEditModalOpen} onOpenChange={setIsEditModalOpen}>
                  <DialogTrigger asChild>
                    <Button variant="outline" data-testid="edit-profile-button">
                      <FaEdit className="h-4 w-4 mr-2" />
                      Edit Profile
                    </Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>Edit Profile</DialogTitle>
                      <DialogDescription>
                        Update your personal information here.
                      </DialogDescription>
                    </DialogHeader>
                    <form onSubmit={handleEditSubmit} className="space-y-4" data-testid="edit-profile-form">
                      <div className="space-y-2">
                        <Label htmlFor="edit-name">Full Name</Label>
                        <Input
                          id="edit-name"
                          value={editFormData.name}
                          onChange={(e) => setEditFormData(prev => ({ ...prev, name: e.target.value }))}
                          placeholder="Enter your full name"
                          data-testid="edit-name-input"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="edit-email">Email Address</Label>
                        <Input
                          id="edit-email"
                          type="email"
                          value={editFormData.email}
                          onChange={(e) => setEditFormData(prev => ({ ...prev, email: e.target.value }))}
                          placeholder="Enter your email"
                          data-testid="edit-email-input"
                        />
                      </div>
                      <div className="flex justify-end space-x-2 pt-4">
                        <Button 
                          type="button" 
                          variant="outline" 
                          onClick={() => setIsEditModalOpen(false)}
                          data-testid="cancel-edit-button"
                        >
                          Cancel
                        </Button>
                        <Button 
                          type="submit" 
                          className="bg-emerald-600 hover:bg-emerald-700"
                          data-testid="save-profile-button"
                        >
                          Save Changes
                        </Button>
                      </div>
                    </form>
                  </DialogContent>
                </Dialog>
              </div>
            </CardHeader>
          </Card>
        </motion.div>

        {/* Profile Stats */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.2 }}
          className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8"
        >
          <Card className="bg-gradient-to-r from-emerald-500 to-emerald-600 text-white">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-emerald-100 text-sm font-medium">Total Applications</p>
                  <p className="text-3xl font-bold">3</p>
                </div>
                <FaFileAlt className="h-8 w-8 text-emerald-200" />
              </div>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-r from-blue-500 to-blue-600 text-white">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-blue-100 text-sm font-medium">Approved Amount</p>
                  <p className="text-3xl font-bold">₹5L</p>
                </div>
                <FaCheckCircle className="h-8 w-8 text-blue-200" />
              </div>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-r from-purple-500 to-purple-600 text-white">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-purple-100 text-sm font-medium">Success Rate</p>
                  <p className="text-3xl font-bold">66%</p>
                </div>
                <FaMoneyBill className="h-8 w-8 text-purple-200" />
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Recent Loan Applications */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.4 }}
        >
          <Card className="shadow-xl bg-white/80 dark:bg-slate-900/80 backdrop-blur-lg">
            <CardHeader>
              <CardTitle className="text-xl text-slate-900 dark:text-white">
                Recent Loan Applications
              </CardTitle>
              <CardDescription className="text-slate-600 dark:text-slate-400">
                Track your loan application history and status
              </CardDescription>
            </CardHeader>
            
            <CardContent>
              {mockApplications.length > 0 ? (
                <div className="space-y-4" data-testid="loan-applications-list">
                  {mockApplications.map((application, index) => (
                    <motion.div
                      key={application.id}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ duration: 0.5, delay: index * 0.1 }}
                      className="border border-slate-200 dark:border-slate-700 rounded-lg p-4 hover:shadow-md transition-shadow"
                    >
                      <div className="flex items-center justify-between mb-3">
                        <div className="flex items-center space-x-3">
                          <div className="flex items-center space-x-2">
                            {getStatusIcon(application.status)}
                            <span className="font-medium text-slate-900 dark:text-white">
                              Application {application.id}
                            </span>
                          </div>
                          <Badge 
                            className={`${getStatusColor(application.status)} text-xs`}
                            data-testid={`status-badge-${application.id}`}
                          >
                            {application.status.charAt(0).toUpperCase() + application.status.slice(1)}
                          </Badge>
                        </div>
                        <span className="text-sm text-slate-600 dark:text-slate-400">
                          {new Date(application.date).toLocaleDateString()}
                        </span>
                      </div>
                      
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                        <div>
                          <p className="text-slate-600 dark:text-slate-400">Loan Amount</p>
                          <p className="font-semibold text-slate-900 dark:text-white">
                            {application.amount}
                          </p>
                        </div>
                        <div>
                          <p className="text-slate-600 dark:text-slate-400">Purpose</p>
                          <p className="font-semibold text-slate-900 dark:text-white">
                            {application.purpose}
                          </p>
                        </div>
                        <div>
                          <p className="text-slate-600 dark:text-slate-400">Current Step</p>
                          <p className="font-semibold text-slate-900 dark:text-white capitalize">
                            {application.workflow_step.replace('_', ' ')}
                          </p>
                        </div>
                      </div>
                      
                      {application.status === 'approved' && (
                        <div className="mt-4 pt-3 border-t border-slate-200 dark:border-slate-700">
                          <Button 
                            size="sm" 
                            className="bg-green-600 hover:bg-green-700"
                            data-testid={`download-docs-${application.id}`}
                          >
                            Download Documents
                          </Button>
                        </div>
                      )}
                    </motion.div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-12">
                  <FaFileAlt className="mx-auto h-12 w-12 text-slate-400 mb-4" />
                  <h3 className="text-lg font-medium text-slate-900 dark:text-white mb-2">
                    No Applications Yet
                  </h3>
                  <p className="text-slate-600 dark:text-slate-400 mb-6">
                    Start your loan journey by creating your first application.
                  </p>
                  <Button 
                    className="bg-gradient-to-r from-emerald-600 to-blue-600 hover:from-emerald-700 hover:to-blue-700"
                    data-testid="start-new-application-button"
                  >
                    Start New Application
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        </motion.div>
      </div>
    </div>
  );
};

export default ProfilePage;