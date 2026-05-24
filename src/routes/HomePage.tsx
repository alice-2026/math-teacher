import { Link } from 'react-router-dom';

const HomePage = () => {
  return (
    <div className="space-y-8">
      <div className="text-center">
        <h1 className="text-5xl font-bold text-primary-600 mb-4">
          📐 数学探索者
        </h1>
        <p className="text-2xl text-gray-700 mb-2">
          MathExplorer - 初中数学拓展自学平台
        </p>
        <p className="text-lg text-gray-600">
          难度介于学校课程与奥数之间，培养数学思维
        </p>
      </div>

      <div className="grid md:grid-cols-3 gap-6">
        <div className="card">
          <h2 className="text-xl font-bold mb-3">🎯 拓展课程</h2>
          <p className="text-gray-600">
            覆盖七、八、九年级完整内容，包含初高中衔接和跨学科应用
          </p>
        </div>

        <div className="card">
          <h2 className="text-xl font-bold mb-3">🎮 游戏化学习</h2>
          <p className="text-gray-600">
            成就系统、积分等级、学习连续天数，让学习更有趣
          </p>
        </div>

        <div className="card">
          <h2 className="text-xl font-bold mb-3">📊 智能追踪</h2>
          <p className="text-gray-600">
            知识地图、错题本、间隔重复，科学管理学习进度
          </p>
        </div>
      </div>

      <div className="text-center">
        <Link to="/grades" className="btn-primary text-xl px-8 py-3">
          开始学习 →
        </Link>
      </div>
    </div>
  );
};

export default HomePage;
