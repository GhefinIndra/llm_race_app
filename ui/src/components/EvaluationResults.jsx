import { Card } from './ui';

export const EvaluationResults = ({ evaluation }) => {
  const { ranking } = evaluation;

  const getScoreColor = (score) => {
    if (score >= 4.5) return 'text-green-600 font-semibold';
    if (score >= 4.0) return 'text-green-500';
    if (score >= 3.5) return 'text-yellow-600';
    if (score >= 3.0) return 'text-orange-500';
    return 'text-red-600';
  };

  return (
    <Card title="Quality Ranking" subtitle="Final rankings based on average scores from all judges">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {ranking.slice(0, 3).map((item) => {
          const podiumClass = item.rank === 1 ? 'rank-1' : item.rank === 2 ? 'rank-2' : 'rank-3';

          return (
            <div
              key={item.llm_name}
              className={`podium-card ${podiumClass} text-center`}
            >
              {/* Trophy Icon SVG */}
              <div className="flex justify-center mb-4">
                <svg
                  className="trophy-icon"
                  width="64"
                  height="64"
                  viewBox="0 0 24 24"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <path
                    d="M12 15C15.866 15 19 11.866 19 8V5H5V8C5 11.866 8.13401 15 12 15ZM12 15V19M8 22H16M16 5V3.6C16 3.26863 15.7314 3 15.4 3H8.6C8.26863 3 8 3.26863 8 3.6V5M3 5H5M19 5H21"
                    stroke={
                      item.rank === 1 ? '#f59e0b' :
                      item.rank === 2 ? '#94a3b8' :
                      '#ea580c'
                    }
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    fill={
                      item.rank === 1 ? 'rgba(251, 191, 36, 0.2)' :
                      item.rank === 2 ? 'rgba(148, 163, 184, 0.2)' :
                      'rgba(251, 146, 60, 0.2)'
                    }
                  />
                </svg>
              </div>

              <div className="text-3xl font-black mb-2" style={{
                color: item.rank === 1 ? '#f59e0b' : item.rank === 2 ? '#6b7280' : '#f97316'
              }}>
                #{item.rank}
              </div>
              <div className="font-bold text-xl mb-3 text-gray-900">
                {item.llm_name}
              </div>
              <div className={`text-4xl font-black ${getScoreColor(item.average_score)}`}>
                {item.average_score.toFixed(2)}
              </div>
              <div className="text-xs font-semibold text-gray-600 mt-2 uppercase tracking-wider">
                Average Score
              </div>
            </div>
          );
        })}
      </div>

      {ranking.length > 3 && (
        <div className="mt-6 pt-6 border-t border-gray-200">
          <div className="space-y-3">
            {ranking.slice(3).map((item) => (
              <div
                key={item.llm_name}
                className="flex items-center justify-between p-4 rounded-lg bg-white border border-gray-200 transition-all hover:shadow-md"
              >
                <div className="flex items-center gap-4">
                  <span className="text-xl font-black text-gray-400 w-12">
                    #{item.rank}
                  </span>
                  <span className="font-semibold text-lg text-gray-900">
                    {item.llm_name}
                  </span>
                </div>
                <span className={`text-2xl font-black ${getScoreColor(item.average_score)}`}>
                  {item.average_score.toFixed(2)}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </Card>
  );
};
