import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Mail, Building, Eye, Shield, Clock, Calendar, LogOut, Edit } from 'lucide-react';

export default function Profile() {
  const navigate = useNavigate();
  const [userData, setUserData] = useState<any>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [editForm, setEditForm] = useState({
    name: '',
    email: '',
    company: ''
  });

  useEffect(() => {
    // Get user data from localStorage (check new location first)
    let storedUser = localStorage.getItem('appshield_user_data');
    
    // Fallback to old location for compatibility
    if (!storedUser) {
      storedUser = localStorage.getItem('appshield_user');
    }
    
    if (storedUser) {
      try {
        const user = JSON.parse(storedUser);
        setUserData(user);
        
        // Build name from firstName and lastName if available
        const fullName = user.firstName && user.lastName 
          ? `${user.firstName} ${user.lastName}`
          : user.name || user.email.split('@')[0];
        
        setEditForm({
          name: fullName,
          email: user.email,
          company: user.company || ''
        });
      } catch (error) {
        console.error('Error parsing user data:', error);
      }
    }
  }, []);

  const handleLogout = () => {
    localStorage.removeItem('appshield_session');
    navigate('/signin');
  };

  const handleEditProfile = () => {
    setIsEditing(true);
  };

  const handleCancelEdit = () => {
    setIsEditing(false);
    // Reset form to original data - build name from firstName and lastName
    const fullName = userData.firstName && userData.lastName 
      ? `${userData.firstName} ${userData.lastName}`
      : userData.name || userData.email.split('@')[0];
    
    setEditForm({
      name: fullName,
      email: userData.email,
      company: userData.company || ''
    });
  };

  const handleSaveProfile = () => {
    // Split name into firstName and lastName
    const nameParts = editForm.name.trim().split(' ');
    const firstName = nameParts[0] || '';
    const lastName = nameParts.slice(1).join(' ') || '';
    
    // Update user data in localStorage
    const updatedUser = {
      ...userData,
      firstName,
      lastName,
      email: editForm.email,
      company: editForm.company
    };
    
    // Save to both locations for compatibility
    localStorage.setItem('appshield_user_data', JSON.stringify(updatedUser));
    localStorage.setItem('appshield_user', JSON.stringify(updatedUser));
    
    setUserData(updatedUser);
    setIsEditing(false);
    
    // Show success message
    alert('Profile updated successfully!');
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setEditForm({
      ...editForm,
      [e.target.name]: e.target.value
    });
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { 
      year: 'numeric', 
      month: 'long', 
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true
    });
  };

  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map(n => n[0])
      .join('')
      .toUpperCase();
  };

  const getDisplayName = () => {
    if (userData.firstName && userData.lastName) {
      return `${userData.firstName} ${userData.lastName}`;
    }
    return userData.name || userData.email.split('@')[0];
  };

  if (!userData) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-gray-900 via-blue-900 to-purple-900">
        <p className="text-white">Loading...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen p-6 bg-gradient-to-br from-gray-900 via-blue-900 to-purple-900">
      <div className="max-w-5xl mx-auto">
        {/* Back Button */}
        <button 
          onClick={() => navigate('/dashboard')}
          className="flex items-center gap-2 text-gray-400 hover:text-white mb-6 transition-colors"
        >
          <ArrowLeft className="w-5 h-5" />
          <span>Back to Dashboard</span>
        </button>

        {/* Account Summary Header */}
        <div className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-3xl p-8 mb-6">
          <h1 className="text-3xl font-bold text-white mb-8">Account Summary</h1>
          
          {!isEditing ? (
            // View Mode
            <div className="flex items-start gap-6">
              {/* Avatar */}
              <div className="w-24 h-24 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full flex items-center justify-center text-white text-3xl font-bold shadow-xl flex-shrink-0">
                {getInitials(getDisplayName())}
              </div>

              {/* User Info */}
              <div className="flex-1">
                <h2 className="text-2xl font-bold text-white mb-2">{getDisplayName()}</h2>
                
                <div className="flex items-center gap-2 text-gray-300 mb-2">
                  <Mail className="w-4 h-4" />
                  <span>{userData.email}</span>
                  {userData.providerVerified && (
                    <span className="px-2 py-0.5 bg-green-500/20 border border-green-500/30 rounded-full text-green-400 text-xs font-medium flex items-center gap-1">
                      <Shield className="w-3 h-3" />
                      Verified Provider
                    </span>
                  )}
                </div>

                {userData.company && (
                  <div className="flex items-center gap-2 text-gray-400">
                    <Building className="w-4 h-4" />
                    <span>{userData.company}</span>
                  </div>
                )}
              </div>
            </div>
          ) : (
            // Edit Mode
            <div className="flex items-start gap-6">
              {/* Avatar */}
              <div className="w-24 h-24 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full flex items-center justify-center text-white text-3xl font-bold shadow-xl flex-shrink-0">
                {getInitials(editForm.name || 'U')}
              </div>

              {/* Edit Form */}
              <div className="flex-1 space-y-4">
                <div>
                  <label className="text-sm text-gray-400 mb-2 block">Full Name</label>
                  <input
                    type="text"
                    name="name"
                    value={editForm.name}
                    onChange={handleInputChange}
                    className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="Enter your name"
                  />
                </div>

                <div>
                  <label className="text-sm text-gray-400 mb-2 block">Email Address</label>
                  <div className="flex items-center gap-2">
                    <input
                      type="email"
                      name="email"
                      value={editForm.email}
                      readOnly
                      disabled
                      className="flex-1 bg-white/5 border border-white/10 rounded-lg px-4 py-3 text-gray-400 cursor-not-allowed opacity-60"
                      placeholder="Enter your email"
                    />
                    {userData.providerVerified && (
                      <span className="px-2 py-0.5 bg-green-500/20 border border-green-500/30 rounded-full text-green-400 text-xs font-medium flex items-center gap-1 whitespace-nowrap">
                        <Shield className="w-3 h-3" />
                        Verified Provider
                      </span>
                    )}
                  </div>
                </div>

                <div>
                  <label className="text-sm text-gray-400 mb-2 block">Company</label>
                  <input
                    type="text"
                    name="company"
                    value={editForm.company}
                    onChange={handleInputChange}
                    className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="Enter your company name"
                  />
                </div>

                <div className="flex gap-3 pt-2">
                  <button
                    onClick={handleSaveProfile}
                    className="flex-1 bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 text-white font-medium py-2 px-4 rounded-lg transition-all shadow-lg flex items-center justify-center gap-2"
                  >
                    <Shield className="w-4 h-4" />
                    Save Changes
                  </button>
                  <button
                    onClick={handleCancelEdit}
                    className="flex-1 bg-white/5 hover:bg-white/10 border border-white/10 text-white font-medium py-2 px-4 rounded-lg transition-all flex items-center justify-center gap-2"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Two Column Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
          {/* Security Section */}
          <div className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-3xl p-6">
            <div className="flex items-center gap-2 mb-6">
              <Shield className="w-5 h-5 text-blue-400" />
              <h3 className="text-xl font-bold text-white">Security</h3>
            </div>

            <div className="space-y-4">
              <div>
                <label className="text-sm text-gray-400 mb-2 block">Password</label>
                <div className="relative">
                  <input
                    type="password"
                    value="************"
                    readOnly
                    className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-3 text-white pr-10"
                  />
                  <button className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white">
                    <Eye className="w-5 h-5" />
                  </button>
                </div>
                <p className="text-xs text-gray-500 mt-2">
                  Last updated: {formatDate(userData.createdAt)}
                </p>
              </div>

              <button className="w-full bg-white/5 hover:bg-white/10 border border-white/10 rounded-lg px-4 py-3 text-white transition-colors">
                Reset Password
              </button>
            </div>
          </div>

          {/* Account Details Section */}
          <div className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-3xl p-6">
            <div className="flex items-center gap-2 mb-6">
              <Shield className="w-5 h-5 text-purple-400" />
              <h3 className="text-xl font-bold text-white">Account Details</h3>
            </div>

            <div className="space-y-4">
              <div className="flex items-center justify-between py-3 border-b border-white/5">
                <div className="flex items-center gap-2 text-gray-400">
                  <Calendar className="w-4 h-4" />
                  <span>Account Created</span>
                </div>
                <span className="text-white font-medium">
                  {formatDate(userData.createdAt)}
                </span>
              </div>

              <div className="flex items-center justify-between py-3 border-b border-white/5">
                <div className="flex items-center gap-2 text-gray-400">
                  <Clock className="w-4 h-4" />
                  <span>Last Login</span>
                </div>
                <span className="text-white font-medium">Just now</span>
              </div>

              <div className="flex items-center justify-between py-3">
                <div className="flex items-center gap-2 text-gray-400">
                  <Shield className="w-4 h-4" />
                  <span>Security Score</span>
                </div>
                <span className="text-green-400 font-bold">80/100 (High)</span>
              </div>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <button 
            onClick={handleEditProfile}
            className="bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700 text-white font-medium py-4 px-6 rounded-xl transition-all shadow-lg flex items-center justify-center gap-2"
          >
            <Edit className="w-5 h-5" />
            Edit Profile
          </button>

          <button 
            onClick={handleLogout}
            className="bg-gradient-to-r from-red-500 to-orange-600 hover:from-red-600 hover:to-orange-700 text-white font-medium py-4 px-6 rounded-xl transition-all shadow-lg flex items-center justify-center gap-2"
          >
            <LogOut className="w-5 h-5" />
            Log Out
          </button>
        </div>
      </div>
    </div>
  );
}