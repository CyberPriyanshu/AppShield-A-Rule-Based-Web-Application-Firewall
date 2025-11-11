import { useState } from 'react';

export default function SignUp() {
  const [firstName, setFirstName] = useState('John');
  const [lastName, setLastName] = useState('Doe');
  const [email, setEmail] = useState('john@gmail.com');
  const [company, setCompany] = useState('INFOSY');
  const [password, setPassword] = useState('John123@#');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const getPasswordStrength = () => {
    if (password.length === 0) return { text: '', color: '', width: '0%' };
    if (password.length < 6) return { text: 'Weak', color: 'bg-red-500', width: '25%' };
    if (password.length < 8) return { text: 'Fair', color: 'bg-yellow-500', width: '50%' };
    if (password.match(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/)) {
      return { text: 'Strong', color: 'bg-green-500', width: '100%' };
    }
    return { text: 'Medium', color: 'bg-orange-500', width: '75%' };
  };

  const passwordStrength = getPasswordStrength();

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-900 via-purple-900 to-indigo-900 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-gradient-to-r from-purple-600 to-purple-700 rounded-2xl mb-6 shadow-2xl">
            <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <h1 className="text-3xl font-bold text-white mb-2">Join AppShield</h1>
          <p className="text-blue-200">Create your account to get started</p>
        </div>

        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-blue-200 mb-1">First Name</label>
              <input
                type="text"
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                className="w-full px-3 py-2 bg-black/20 border border-white/20 rounded-lg text-white placeholder-gray-400 focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all duration-200"
                placeholder="John"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-blue-200 mb-1">Last Name</label>
              <input
                type="text"
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                className="w-full px-3 py-2 bg-white/20 border border-white/20 rounded-lg text-gray-800 placeholder-gray-600 focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all duration-200"
                placeholder="Doe"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-blue-200 mb-1">Email Address</label>
            <div className="relative">
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3 py-2 bg-black/20 border border-white/20 rounded-lg text-white placeholder-gray-400 focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all duration-200 pr-20"
                placeholder="john@gmail.com"
              />
              <span className="absolute right-3 top-2 text-xs text-green-400 bg-green-500/20 px-2 py-1 rounded">
                ✓ Verified
              </span>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-blue-200 mb-1">Company</label>
            <input
              type="text"
              value={company}
              onChange={(e) => setCompany(e.target.value)}
              className="w-full px-3 py-2 bg-white/20 border border-white/20 rounded-lg text-gray-800 placeholder-gray-600 focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all duration-200"
              placeholder="INFOSY"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-blue-200 mb-1">Password</label>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-3 py-2 bg-black/20 border border-white/20 rounded-lg text-white placeholder-gray-400 focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all duration-200 pr-12"
                placeholder="John123@#"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-2.5 w-5 h-5 text-gray-400 hover:text-white transition-colors"
              >
                {showPassword ? '👁️‍🗨️' : '👁️'}
              </button>
            </div>
            
            {password && (
              <div className="mt-2">
                <div className="flex justify-between items-center mb-1">
                  <span className="text-sm text-blue-200">Password Strength: {passwordStrength.text}</span>
                </div>
                <div className="w-full bg-gray-600 rounded-full h-2">
                  <div
                    className={`h-2 rounded-full transition-all duration-300 ${passwordStrength.color}`}
                    style={{ width: passwordStrength.width }}
                  ></div>
                </div>
                <div className="mt-2 text-xs text-blue-300">
                  <p>Suggestions:</p>
                  <ul className="ml-2 space-y-1">
                    <li className="flex items-center">
                      <span className="text-green-400 mr-1">✓</span> Great! This is a strong password
                    </li>
                  </ul>
                </div>
                <div className="mt-2 text-xs text-blue-300">
                  <p>Requirements:</p>
                  <div className="ml-2 grid grid-cols-2 gap-1 mt-1">
                    <div className="flex items-center">
                      <span className="text-green-400 mr-1">✓</span> 8+ characters
                    </div>
                    <div className="flex items-center">
                      <span className="text-green-400 mr-1">✓</span> Uppercase letter
                    </div>
                    <div className="flex items-center">
                      <span className="text-green-400 mr-1">✓</span> Lowercase letter
                    </div>
                    <div className="flex items-center">
                      <span className="text-green-400 mr-1">✓</span> Number
                    </div>
                    <div className="flex items-center">
                      <span className="text-green-400 mr-1">✓</span> Special character
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-blue-200 mb-1">Confirm Password</label>
            <div className="relative">
              <input
                type={showConfirmPassword ? 'text' : 'password'}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="w-full px-3 py-2 bg-black/20 border border-white/20 rounded-lg text-white placeholder-gray-400 focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all duration-200 pr-12"
                placeholder="••••••••"
              />
              <button
                type="button"
                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                className="absolute right-3 top-2.5 w-5 h-5 text-gray-400 hover:text-white transition-colors"
              >
                {showConfirmPassword ? '👁️‍🗨️' : '👁️'}
              </button>
            </div>
          </div>

          <button className="w-full py-3 bg-gradient-to-r from-purple-600 to-blue-600 text-white rounded-xl font-semibold hover:from-purple-700 hover:to-blue-700 transform hover:scale-105 transition-all duration-200 shadow-lg">
            Create Account
          </button>

          <div className="text-center">
            <p className="text-blue-200">
              Already have an account? <a href="#" className="text-purple-300 hover:text-purple-200 transition-colors">Sign in</a>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}