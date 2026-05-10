export type Question = {
  id: string;
  topicId: string;
  question: string;
  answer: string;
  llm_extra_context: string;
};

export type SafeQuestion = {
  id: string;
  topicId: string;
  question: string;
  stats?: {
    correctAnswers: number;
    incorrectAnswers: number;
    partialAnswers: number;
  };
};

export type Topic = {
  id: string;
  title: string;
  questions: Question[];
};

export const topics: Topic[] = [
  {
    id: "css-basics",
    title: "CSS Basics",
    questions: [
      {
        id: "q_css_1",
        topicId: "css-basics",
        question: "What does CSS stand for?",
        answer: "Cascading Style Sheets",
        llm_extra_context: "The user should mention 'Cascading', 'Style', and 'Sheets'.",
      },
      {
        id: "q_css_2",
        topicId: "css-basics",
        question: "What is the difference between margin and padding?",
        answer: "Margin is the space outside the border of an element, while padding is the space inside the border, between the border and the content.",
        llm_extra_context: "Margin = outside border, padding = inside border.",
      },
      {
        id: "q_css_3",
        topicId: "css-basics",
        question: "What is the box model?",
        answer: "The CSS box model is a box that wraps around every HTML element. It consists of: margins, borders, padding, and the actual content.",
        llm_extra_context: "Should mention content, padding, border, and margin.",
      }
    ]
  },
  {
    id: "js-fundamentals",
    title: "JavaScript Fundamentals",
    questions: [
      {
        id: "q_js_1",
        topicId: "js-fundamentals",
        question: "What is a closure in JavaScript?",
        answer: "A closure is the combination of a function bundled together (enclosed) with references to its surrounding state (the lexical environment). In other words, a closure gives you access to an outer function's scope from an inner function.",
        llm_extra_context: "Key concepts: inner function accessing outer function's scope/variables, even after outer function has returned.",
      },
      {
        id: "q_js_2",
        topicId: "js-fundamentals",
        question: "Explain the difference between let, const, and var.",
        answer: "var is function-scoped and can be redeclared. let is block-scoped and can be reassigned but not redeclared. const is block-scoped and cannot be reassigned or redeclared.",
        llm_extra_context: "Mention scope (block vs function) and reassignment/redeclaration rules.",
      },
      {
        id: "q_js_3",
        topicId: "js-fundamentals",
        question: "What is the event loop?",
        answer: "The event loop is a mechanism that allows JavaScript to perform non-blocking I/O operations by offloading operations to the system kernel whenever possible. It constantly checks the call stack and the callback queue, pushing callbacks to the stack when it's empty.",
        llm_extra_context: "Should mention call stack, callback/task queue, and how it handles asynchronous operations.",
      }
    ]
  }
];

export function getTopicById(id: string): Topic | undefined {
  return topics.find(t => t.id === id);
}

export function getAllTopics(): Topic[] {
  return topics;
}

export function getQuestionById(id: string): Question | undefined {
  for (const topic of topics) {
    const q = topic.questions.find(q => q.id === id);
    if (q) return q;
  }
  return undefined;
}
