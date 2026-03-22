import api from './api';

export class FitWalletService {
  static async signup(name, email, password) {
    try {
      const response = await api.post('/fitwallet/signup', {
        name,
        email,
        password
      });
      
      // Store token and user data
      localStorage.setItem('fitWalletToken', response.data.access_token);
      localStorage.setItem('fitWalletUser', JSON.stringify(response.data.user));
      
      return response.data;
    } catch (error) {
      throw new Error(error.response?.data?.detail || 'Signup failed');
    }
  }

  static async login(email, password) {
    try {
      const response = await api.post('/fitwallet/login', {
        email,
        password
      });
      
      localStorage.setItem('fitWalletToken', response.data.access_token);
      localStorage.setItem('fitWalletUser', JSON.stringify(response.data.user));
      
      return response.data;
    } catch (error) {
      throw new Error(error.response?.data?.detail || 'Login failed');
    }
  }

  static async forgotPassword(email) {
    try {
      const response = await api.post('/fitwallet/forgot-password', { email });
      return response.data;
    } catch (error) {
      throw new Error(error.response?.data?.detail || 'Failed to send OTP');
    }
  }

  static async resetPassword(email, otp, newPassword) {
    try {
      const response = await api.post('/fitwallet/reset-password', {
        email,
        otp,
        new_password: newPassword
      });
      return response.data;
    } catch (error) {
      throw new Error(error.response?.data?.detail || 'Password reset failed');
    }
  }

  static async getProfile() {
    try {
      const token = this.getToken();
      const response = await api.get('/fitwallet/profile', {
        headers: { Authorization: `Bearer ${token}` }
      });
      return response.data;
    } catch (error) {
      throw new Error('Failed to fetch profile');
    }
  }

  static async updateProfile(name, ftcAddress) {
    try {
      const token = this.getToken();
      const response = await api.put('/fitwallet/profile', 
        { name, ftc_address: ftcAddress },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      return response.data;
    } catch (error) {
      throw new Error(error.response?.data?.detail || 'Profile update failed');
    }
  }

  static async sendFTC(toAddress, amount, memo = '') {
    try {
      const token = this.getToken();
      const response = await api.post('/fitwallet/send',
        { to_address: toAddress, amount, memo },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      return response.data;
    } catch (error) {
      throw new Error(error.response?.data?.detail || 'Transaction failed');
    }
  }

  static async getBalance() {
    try {
      const token = this.getToken();
      const response = await api.get('/fitwallet/balance', {
        headers: { Authorization: `Bearer ${token}` }
      });
      return response.data;
    } catch (error) {
      throw new Error('Failed to fetch balance');
    }
  }

  static getToken() {
    return localStorage.getItem('fitWalletToken');
  }

  static getUser() {
    const userData = localStorage.getItem('fitWalletUser');
    return userData ? JSON.parse(userData) : null;
  }

  static isConnected() {
    return !!this.getToken();
  }

  static disconnect() {
    localStorage.removeItem('fitWalletToken');
    localStorage.removeItem('fitWalletUser');
  }

  static getAddress() {
    const user = this.getUser();
    return user?.ftc_address || null;
  }
}
