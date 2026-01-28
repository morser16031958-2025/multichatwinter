
import { User } from '../types';

const USERS_DB_KEY = 'multichat_winter_users_db';

export const db = {
  getUsers: (): User[] => {
    const data = localStorage.getItem(USERS_DB_KEY);
    let users = data ? JSON.parse(data) : [];
    
    // Seed default user for testing if DB is empty
    if (users.length === 0) {
      const defaultUser: User = {
        login: 'msd',
        password: '123456' as any,
        fullName: 'Test MSD User',
        apiKey: '',
        usdLimit: 0.05,
        usdBalance: 0.05,
        lastLoginDate: Date.now()
      };
      users = [defaultUser];
      localStorage.setItem(USERS_DB_KEY, JSON.stringify(users));
    }
    return users;
  },

  register: (login: string, password: string): User => {
    const users = db.getUsers();
    if (users.find(u => u.login === login)) {
      throw new Error("User already exists");
    }
    
    const newUser: User = {
      login,
      password,
      fullName: `User_${login}`, 
      apiKey: '', 
      usdLimit: 0.05,
      usdBalance: 0.05,
      lastLoginDate: Date.now()
    };
    
    users.push(newUser);
    localStorage.setItem(USERS_DB_KEY, JSON.stringify(users));
    
    const { password: _, ...userWithoutPassword } = newUser;
    return userWithoutPassword as User;
  },

  login: (login: string, password: string): User => {
    const users = db.getUsers();
    const userIndex = users.findIndex(u => u.login === login && String(u.password) === String(password));
    
    if (userIndex === -1) {
      throw new Error("Invalid login or password. If you haven't registered yet, please use the Register tab.");
    }

    const updatedUser = { 
      ...users[userIndex], 
      lastLoginDate: Date.now()
    };
    
    users[userIndex] = updatedUser;
    localStorage.setItem(USERS_DB_KEY, JSON.stringify(users));
    
    const { password: _, ...userWithoutPassword } = updatedUser;
    return userWithoutPassword as User;
  },

  updateApiKey: (login: string, apiKey: string): User => {
    const users = db.getUsers();
    const userIndex = users.findIndex(u => u.login === login);
    if (userIndex === -1) throw new Error("User not found");

    const updatedUser = { ...users[userIndex], apiKey };
    users[userIndex] = updatedUser;
    localStorage.setItem(USERS_DB_KEY, JSON.stringify(users));

    const { password: _, ...userWithoutPassword } = updatedUser;
    return userWithoutPassword as User;
  },

  updateUserLimit: (login: string, newLimit: number): User => {
    const users = db.getUsers();
    const userIndex = users.findIndex(u => u.login === login);
    if (userIndex === -1) throw new Error("User not found");

    const updatedUser = { ...users[userIndex], usdLimit: newLimit };
    users[userIndex] = updatedUser;
    localStorage.setItem(USERS_DB_KEY, JSON.stringify(users));

    const { password: _, ...userWithoutPassword } = updatedUser;
    return userWithoutPassword as User;
  }
};
