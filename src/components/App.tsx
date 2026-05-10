import React, { useState, useEffect } from 'react';

type TopicSummary = {
  id: string;
  title: string;
  coveredQuestions: number;
  totalQuestions: number;
  coveragePercentage: number;
};

type SafeQuestion = {
  id: string;
  topicId: string;
  question: string;
  stats?: {
    correctAnswers: number;
    incorrectAnswers: number;
    partialAnswers: number;
  };
};

type TopicDetail = TopicSummary & {
  queue: SafeQuestion[];
};

type EvaluationResult = {
  verdict: 'correct' | 'partial' | 'incorrect';
  explanation: string;
  canonicalAnswer: string;
};

export default function App() {
  const [topics, setTopics] = useState<TopicSummary[]>([]);
  const [selectedTopicId, setSelectedTopicId] = useState<string | null>(null);
  const [topicDetail, setTopicDetail] = useState<TopicDetail | null>(null);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [userAnswer, setUserAnswer] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [evalResult, setEvalResult] = useState<EvaluationResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchTopics();
  }, []);

  useEffect(() => {
    if (selectedTopicId) {
      fetchTopicDetail(selectedTopicId);
    }
  }, [selectedTopicId]);

  const fetchTopics = async () => {
    try {
      const res = await fetch('/api/topics');
      if (!res.ok) throw new Error('Failed to fetch topics');
      const data = await res.json();
      setTopics(data);
      if (data.length > 0 && !selectedTopicId) {
        setSelectedTopicId(data[0].id);
      }
    } catch (err: any) {
      setError(err.message);
    }
  };

  const fetchTopicDetail = async (topicId: string) => {
    setTopicDetail(null);
    setCurrentQuestionIndex(0);
    setEvalResult(null);
    setUserAnswer('');
    setError(null);
    try {
      const res = await fetch(`/api/topic/${topicId}`);
      if (!res.ok) throw new Error('Failed to fetch topic details');
      const data = await res.json();
      setTopicDetail({
        ...data.topic,
        queue: data.queue
      });
    } catch (err: any) {
      setError(err.message);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userAnswer.trim() || !topicDetail || !topicDetail.queue[currentQuestionIndex]) return;

    setIsSubmitting(true);
    setError(null);
    try {
      const res = await fetch('/api/answer', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          questionId: topicDetail.queue[currentQuestionIndex].id,
          userAnswer: userAnswer.trim()
        })
      });
      
      const data = await res.json();
      
      if (!res.ok) {
        throw new Error(data.error || 'Failed to evaluate answer');
      }
      
      setEvalResult(data);
      
      // Update local topicDetail stats and coverage reactively
      setTopicDetail(prev => {
        if (!prev) return prev;
        
        const newQueue = [...prev.queue];
        const currentQ = { ...newQueue[currentQuestionIndex] };
        
        const oldStats = currentQ.stats || { correctAnswers: 0, incorrectAnswers: 0, partialAnswers: 0 };
        const wasCovered = oldStats.correctAnswers >= oldStats.incorrectAnswers + 3;
        
        currentQ.stats = { ...oldStats };
        if (data.verdict === 'correct') currentQ.stats.correctAnswers++;
        else if (data.verdict === 'incorrect') currentQ.stats.incorrectAnswers++;
        else if (data.verdict === 'partial') currentQ.stats.partialAnswers++;
        
        newQueue[currentQuestionIndex] = currentQ;
        
        const isCovered = currentQ.stats.correctAnswers >= currentQ.stats.incorrectAnswers + 3;
        
        let newCoveredQuestions = prev.coveredQuestions;
        if (!wasCovered && isCovered) {
          newCoveredQuestions++;
        } else if (wasCovered && !isCovered) {
          newCoveredQuestions--;
        }
        
        const newCoveragePercentage = prev.totalQuestions > 0 
          ? Math.round((newCoveredQuestions / prev.totalQuestions) * 100) 
          : 0;

        return {
          ...prev,
          queue: newQueue,
          coveredQuestions: newCoveredQuestions,
          coveragePercentage: newCoveragePercentage
        };
      });
      
      // Refresh topics to update coverage in sidebar
      fetchTopics();
      
    } catch (err: any) {
      setError(err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleNextQuestion = () => {
    if (!topicDetail) return;
    
    if (currentQuestionIndex < topicDetail.queue.length - 1) {
      setCurrentQuestionIndex(prev => prev + 1);
      setEvalResult(null);
      setUserAnswer('');
      setError(null);
    } else {
      // Re-fetch topic to get a new queue
      fetchTopicDetail(topicDetail.id);
    }
  };

  return (
    <div className="flex h-screen bg-base-200">
      {/* Sidebar */}
      <div className="w-64 bg-base-100 border-r border-base-300 flex flex-col">
        <div className="p-4 border-b border-base-300">
          <h1 className="text-xl font-bold">AI Quiz Practice</h1>
        </div>
        <div className="flex-1 overflow-y-auto p-2">
          {topics.map(topic => (
            <button
              key={topic.id}
              onClick={() => setSelectedTopicId(topic.id)}
              className={`w-full text-left p-3 rounded-lg mb-2 flex justify-between items-center transition-colors ${
                selectedTopicId === topic.id ? 'bg-primary text-primary-content' : 'hover:bg-base-200'
              }`}
            >
              <span className="font-medium truncate mr-2">{topic.title}</span>
              <span className={`text-xs px-2 py-1 rounded-full ${
                selectedTopicId === topic.id ? 'bg-primary-content/20' : 'bg-base-300'
              }`}>
                {topic.coveragePercentage}%
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {error && (
          <div className="p-4 m-4 alert alert-error shadow-lg">
            <span>{error}</span>
            <button className="btn btn-sm btn-ghost" onClick={() => setError(null)}>✕</button>
          </div>
        )}

        {topicDetail ? (
          <div className="flex-1 flex flex-col p-8 max-w-4xl mx-auto w-full">
            {/* Topic Header */}
            <div className="flex justify-between items-end mb-8 bg-base-100 p-6 rounded-xl shadow-sm">
              <div>
                <h2 className="text-3xl font-bold mb-2">{topicDetail.title}</h2>
                <p className="text-base-content/70">
                  {topicDetail.coveredQuestions} of {topicDetail.totalQuestions} questions covered
                </p>
              </div>
              <div className="text-right">
                <div className="text-4xl font-bold text-primary">{topicDetail.coveragePercentage}%</div>
                <div className="text-sm text-base-content/60 uppercase tracking-wider font-semibold mt-1">Coverage</div>
              </div>
            </div>

            {/* Question Area */}
            {topicDetail.queue.length > 0 ? (
              <div className="flex-1 flex flex-col">
                <div className="bg-base-100 p-8 rounded-xl shadow-sm mb-6">
                  <div className="flex flex-wrap gap-2 mb-4">
                    {/* <div className="badge badge-neutral">Question {currentQuestionIndex + 1} of {topicDetail.queue.length}</div> */}
                    {topicDetail.queue[currentQuestionIndex].stats && (
                      <>
                        <div className="badge badge-success">
                          {topicDetail.queue[currentQuestionIndex].stats.correctAnswers} Correct
                        </div>
                        <div className="badge badge-error">
                          {topicDetail.queue[currentQuestionIndex].stats.incorrectAnswers} Incorrect
                        </div>
                        <div className="badge badge-info badge-outline">
                          {Math.max(0, (topicDetail.queue[currentQuestionIndex].stats.incorrectAnswers + 3) - topicDetail.queue[currentQuestionIndex].stats.correctAnswers)} more correct answer to cover
                        </div>
                      </>
                    )}
                  </div>
                  <h3 className="text-2xl font-medium leading-relaxed">
                    {topicDetail.queue[currentQuestionIndex].question}
                  </h3>
                </div>

                {!evalResult ? (
                  <form onSubmit={handleSubmit} className="flex flex-col gap-4">
                    <textarea
                      className="textarea textarea-bordered w-full h-40 text-lg leading-relaxed p-4"
                      placeholder="Type your answer here..."
                      value={userAnswer}
                      onChange={(e) => setUserAnswer(e.target.value)}
                      disabled={isSubmitting}
                      autoFocus
                    />
                    <div className="flex justify-end">
                      <button 
                        type="submit" 
                        className="btn btn-primary px-8"
                        disabled={isSubmitting || !userAnswer.trim()}
                      >
                        {isSubmitting ? (
                          <><span className="loading loading-spinner"></span> Evaluating...</>
                        ) : 'Submit Answer'}
                      </button>
                    </div>
                  </form>
                ) : (
                  <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
                    <div className={`alert mb-6 ${
                      evalResult.verdict === 'correct' ? 'alert-success' :
                      evalResult.verdict === 'partial' ? 'alert-warning' :
                      'alert-error'
                    }`}>
                      <div>
                        <h4 className="font-bold text-lg capitalize mb-1">{evalResult.verdict}</h4>
                        <p>{evalResult.explanation}</p>
                      </div>
                    </div>

                    <div className="bg-base-100 p-6 rounded-xl shadow-sm mb-6 border border-base-200">
                      <h4 className="font-bold text-sm uppercase tracking-wider text-base-content/60 mb-3">Canonical Answer</h4>
                      <p className="text-lg leading-relaxed">{evalResult.canonicalAnswer}</p>
                    </div>

                    <div className="flex justify-end">
                      <button 
                        onClick={handleNextQuestion}
                        className="btn btn-primary px-8"
                        autoFocus
                      >
                        Next Question
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="text-center py-20 bg-base-100 rounded-xl shadow-sm">
                <h3 className="text-2xl font-bold mb-2">No questions available</h3>
                <p className="text-base-content/70">This topic currently has no questions.</p>
              </div>
            )}
          </div>
        ) : (
          <div className="flex-1 flex items-center justify-center">
            <span className="loading loading-spinner loading-lg text-primary"></span>
          </div>
        )}
      </div>
    </div>
  );
}
