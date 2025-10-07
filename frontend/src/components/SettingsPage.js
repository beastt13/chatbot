import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { useAuth, useTheme } from '../App';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Switch } from './ui/switch';
import { Separator } from './ui/separator';
import { 
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from './ui/collapsible';
import { 
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from './ui/dialog';
import { toast } from 'sonner';
import { 
  FaUser, 
  FaBell, 
  FaShieldAlt, 
  FaEye,
  FaChevronDown,
  FaChevronUp,
  FaTrash,
  FaExclamationTriangle,
  FaMoon,
  FaSun,
  FaLock
} from 'react-icons/fa';

const SettingsPage = () => {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const [openSections, setOpenSections] = useState({
    account: true,
    notifications: false,
    privacy: false,
    appearance: false
  });
  
  const [settings, setSettings] = useState({
    emailNotifications: true,
    smsNotifications: false,
    marketingEmails: true,
    securityAlerts: true,
    twoFactorAuth: false,
    dataSharing: false,
    profileVisibility: 'private'
  });
  
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState('');

  const toggleSection = (section) => {
    setOpenSections(prev => ({
      ...prev,
      [section]: !prev[section]
    }));
  };

  const updateSetting = (key, value) => {
    setSettings(prev => ({
      ...prev,
      [key]: value
    }));
    toast.success('Setting updated successfully!');
  };

  const handleDeleteAccount = () => {
    if (deleteConfirmText === 'DELETE') {
      // In a real app, this would call an API to delete the account
      toast.success('Account deletion initiated. You will be contacted within 24 hours.');
      setIsDeleteModalOpen(false);
      setDeleteConfirmText('');
      logout();
    } else {
      toast.error('Please type "DELETE" to confirm account deletion.');
    }
  };

  const settingSections = [
    {
      id: 'account',
      title: 'Account Settings',
      description: 'Manage your account information and preferences',
      icon: <FaUser className="h-5 w-5 text-slate-600 dark:text-slate-400" />,
      content: (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="account-name">Full Name</Label>
              <Input 
                id="account-name" 
                defaultValue={user?.name || ''} 
                data-testid="account-name-input"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="account-email">Email Address</Label>
              <Input 
                id="account-email" 
                type="email" 
                defaultValue={user?.email || ''} 
                data-testid="account-email-input"
              />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="phone">Phone Number</Label>
            <Input 
              id="phone" 
              type="tel" 
              placeholder="Enter your phone number" 
              data-testid="phone-input"
            />
          </div>
          <Button className="bg-emerald-600 hover:bg-emerald-700" data-testid="save-account-button">
            Save Changes
          </Button>
        </div>
      )
    },
    {
      id: 'notifications',
      title: 'Notification Preferences',
      description: 'Configure how you receive updates and alerts',
      icon: <FaBell className="h-5 w-5 text-slate-600 dark:text-slate-400" />,
      content: (
        <div className="space-y-6">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label className="text-base">Email Notifications</Label>
                <p className="text-sm text-slate-600 dark:text-slate-400">
                  Receive loan updates and important messages via email
                </p>
              </div>
              <Switch
                checked={settings.emailNotifications}
                onCheckedChange={(checked) => updateSetting('emailNotifications', checked)}
                data-testid="email-notifications-switch"
              />
            </div>
            
            <Separator />
            
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label className="text-base">SMS Notifications</Label>
                <p className="text-sm text-slate-600 dark:text-slate-400">
                  Get instant updates via text messages
                </p>
              </div>
              <Switch
                checked={settings.smsNotifications}
                onCheckedChange={(checked) => updateSetting('smsNotifications', checked)}
                data-testid="sms-notifications-switch"
              />
            </div>
            
            <Separator />
            
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label className="text-base">Marketing Emails</Label>
                <p className="text-sm text-slate-600 dark:text-slate-400">
                  Receive promotional offers and product updates
                </p>
              </div>
              <Switch
                checked={settings.marketingEmails}
                onCheckedChange={(checked) => updateSetting('marketingEmails', checked)}
                data-testid="marketing-emails-switch"
              />
            </div>
            
            <Separator />
            
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label className="text-base">Security Alerts</Label>
                <p className="text-sm text-slate-600 dark:text-slate-400">
                  Get notified about login attempts and security issues
                </p>
              </div>
              <Switch
                checked={settings.securityAlerts}
                onCheckedChange={(checked) => updateSetting('securityAlerts', checked)}
                data-testid="security-alerts-switch"
              />
            </div>
          </div>
        </div>
      )
    },
    {
      id: 'privacy',
      title: 'Privacy & Security',
      description: 'Control your privacy settings and security options',
      icon: <FaShieldAlt className="h-5 w-5 text-slate-600 dark:text-slate-400" />,
      content: (
        <div className="space-y-6">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label className="text-base">Two-Factor Authentication</Label>
                <p className="text-sm text-slate-600 dark:text-slate-400">
                  Add an extra layer of security to your account
                </p>
              </div>
              <Switch
                checked={settings.twoFactorAuth}
                onCheckedChange={(checked) => updateSetting('twoFactorAuth', checked)}
                data-testid="two-factor-auth-switch"
              />
            </div>
            
            <Separator />
            
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label className="text-base">Data Sharing</Label>
                <p className="text-sm text-slate-600 dark:text-slate-400">
                  Allow sharing anonymized data for service improvement
                </p>
              </div>
              <Switch
                checked={settings.dataSharing}
                onCheckedChange={(checked) => updateSetting('dataSharing', checked)}
                data-testid="data-sharing-switch"
              />
            </div>
            
            <Separator />
            
            <div className="space-y-2">
              <Label>Change Password</Label>
              <div className="space-y-3">
                <Input 
                  type="password" 
                  placeholder="Current password" 
                  data-testid="current-password-input"
                />
                <Input 
                  type="password" 
                  placeholder="New password" 
                  data-testid="new-password-input"
                />
                <Input 
                  type="password" 
                  placeholder="Confirm new password" 
                  data-testid="confirm-new-password-input"
                />
                <Button variant="outline" data-testid="change-password-button">
                  <FaLock className="h-4 w-4 mr-2" />
                  Change Password
                </Button>
              </div>
            </div>
          </div>
        </div>
      )
    },
    {
      id: 'appearance',
      title: 'Appearance',
      description: 'Customize the look and feel of your interface',
      icon: theme === 'dark' ? <FaMoon className="h-5 w-5 text-slate-600 dark:text-slate-400" /> : <FaSun className="h-5 w-5 text-slate-600 dark:text-slate-400" />,
      content: (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label className="text-base">Dark Mode</Label>
              <p className="text-sm text-slate-600 dark:text-slate-400">
                Switch between light and dark themes
              </p>
            </div>
            <div className="flex items-center space-x-3">
              <FaSun className="h-4 w-4 text-yellow-500" />
              <Switch
                checked={theme === 'dark'}
                onCheckedChange={toggleTheme}
                data-testid="theme-toggle-switch"
              />
              <FaMoon className="h-4 w-4 text-blue-500" />
            </div>
          </div>
        </div>
      )
    }
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50 dark:from-slate-900 dark:to-slate-800 pt-16">
      <div className="max-w-4xl mx-auto p-6">
        
        {/* Settings Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
          className="mb-8"
        >
          <h1 className="text-4xl font-bold text-slate-900 dark:text-white mb-2">
            Settings
          </h1>
          <p className="text-slate-600 dark:text-slate-400 text-lg">
            Manage your account preferences and security settings
          </p>
        </motion.div>

        {/* Settings Sections */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.2 }}
          className="space-y-4"
        >
          {settingSections.map((section, index) => (
            <motion.div
              key={section.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: index * 0.1 }}
            >
              <Card className="shadow-lg bg-white/80 dark:bg-slate-900/80 backdrop-blur-lg">
                <Collapsible
                  open={openSections[section.id]}
                  onOpenChange={() => toggleSection(section.id)}
                >
                  <CollapsibleTrigger asChild>
                    <CardHeader className="cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors" data-testid={`settings-section-${section.id}`}>
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-3">
                          {section.icon}
                          <div>
                            <CardTitle className="text-lg text-slate-900 dark:text-white">
                              {section.title}
                            </CardTitle>
                            <CardDescription className="text-slate-600 dark:text-slate-400">
                              {section.description}
                            </CardDescription>
                          </div>
                        </div>
                        {openSections[section.id] ? (
                          <FaChevronUp className="h-4 w-4 text-slate-400" />
                        ) : (
                          <FaChevronDown className="h-4 w-4 text-slate-400" />
                        )}
                      </div>
                    </CardHeader>
                  </CollapsibleTrigger>
                  
                  <CollapsibleContent>
                    <CardContent className="pt-0">
                      <Separator className="mb-6" />
                      {section.content}
                    </CardContent>
                  </CollapsibleContent>
                </Collapsible>
              </Card>
            </motion.div>
          ))}
        </motion.div>

        {/* Danger Zone */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.6 }}
          className="mt-8"
        >
          <Card className="border-red-200 dark:border-red-800 bg-red-50/50 dark:bg-red-900/10 shadow-lg">
            <CardHeader>
              <div className="flex items-center space-x-3">
                <FaExclamationTriangle className="h-5 w-5 text-red-600 dark:text-red-400" />
                <div>
                  <CardTitle className="text-lg text-red-900 dark:text-red-100">
                    Danger Zone
                  </CardTitle>
                  <CardDescription className="text-red-700 dark:text-red-300">
                    Irreversible and destructive actions
                  </CardDescription>
                </div>
              </div>
            </CardHeader>
            
            <CardContent>
              <div className="space-y-4">
                <div className="flex items-center justify-between p-4 border border-red-200 dark:border-red-800 rounded-lg bg-white dark:bg-red-900/20">
                  <div>
                    <h4 className="font-medium text-red-900 dark:text-red-100">Delete Account</h4>
                    <p className="text-sm text-red-700 dark:text-red-300">
                      Permanently delete your account and all associated data
                    </p>
                  </div>
                  
                  <Dialog open={isDeleteModalOpen} onOpenChange={setIsDeleteModalOpen}>
                    <DialogTrigger asChild>
                      <Button variant="destructive" data-testid="delete-account-button">
                        <FaTrash className="h-4 w-4 mr-2" />
                        Delete Account
                      </Button>
                    </DialogTrigger>
                    
                    <DialogContent>
                      <DialogHeader>
                        <DialogTitle className="text-red-900 dark:text-red-100">
                          Delete Account
                        </DialogTitle>
                        <DialogDescription className="text-red-700 dark:text-red-300">
                          This action cannot be undone. This will permanently delete your account
                          and remove all your data from our servers.
                        </DialogDescription>
                      </DialogHeader>
                      
                      <div className="space-y-4">
                        <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4">
                          <p className="text-sm text-red-800 dark:text-red-200 font-medium mb-2">
                            Please type "DELETE" to confirm:
                          </p>
                          <Input
                            value={deleteConfirmText}
                            onChange={(e) => setDeleteConfirmText(e.target.value)}
                            placeholder="Type DELETE to confirm"
                            className="border-red-300 dark:border-red-700"
                            data-testid="delete-confirmation-input"
                          />
                        </div>
                        
                        <div className="flex justify-end space-x-2">
                          <Button 
                            variant="outline" 
                            onClick={() => setIsDeleteModalOpen(false)}
                            data-testid="cancel-delete-button"
                          >
                            Cancel
                          </Button>
                          <Button 
                            variant="destructive"
                            onClick={handleDeleteAccount}
                            disabled={deleteConfirmText !== 'DELETE'}
                            data-testid="confirm-delete-button"
                          >
                            Delete Account
                          </Button>
                        </div>
                      </div>
                    </DialogContent>
                  </Dialog>
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </div>
    </div>
  );
};

export default SettingsPage;