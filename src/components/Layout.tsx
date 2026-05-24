import React from 'react';
import { Link } from 'react-router-dom';

interface LayoutProps {
  children: React.ReactNode;
}

const Layout: React.FC<LayoutProps> = ({ children }) => {
  return (
    <div className="min-h-screen flex flex-col">
      <header className="bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center">
              <Link to="/" className="text-2xl font-bold text-primary-600">
                📐 数学探索者
              </Link>
            </div>
            <nav className="flex space-x-4">
              <Link to="/grades" className="btn-primary">
                开始学习
              </Link>
              <Link to="/progress" className="btn-secondary">
                学习进度
              </Link>
              <Link to="/achievements" className="btn-secondary">
                成就
              </Link>
              <Link to="/settings" className="btn-secondary">
                设置
              </Link>
            </nav>
          </div>
        </div>
      </header>

      <main className="flex-1">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {children}
        </div>
      </main>

      <footer className="bg-white border-t">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <p className="text-center text-gray-600">
            © 2026 数学探索者 MathExplorer | 让数学学习更深入、更有趣
          </p>
        </div>
      </footer>
    </div>
  );
};

export default Layout;
