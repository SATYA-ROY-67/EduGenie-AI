import type { AnswerKey, QuizAttempt, QuizQuestion } from "@/lib/studyTools";

export interface DemoQuestion {
  /** What the button says about the question. */
  label: string;
  question: string;
  /** Shown, and marked as saved, when a live AI answer is not available. */
  savedAnswer: string;
}

/** One question per language, to show that the answer follows the student. */
export const DEMO_QUESTIONS: DemoQuestion[] = [
  {
    label: "Ask in Hinglish",
    question: "Recursion kya hota hai? Simple example ke saath samjhao",
    savedAnswer: `## Recursion kya hai?

Jab ek function **khud ko hi call** karta hai, use **recursion** kehte hain. Har call problem ko thoda chhota karti hai.

**Real life example:** Tum line mein khade ho aur apna number jaanna hai. Tum aage wale se poochte ho, woh apne aage wale se, aur aise hi pehle bande tak. Pehla bolta hai "main 1", phir har koi +1 karke peeche batata hai.

### Do zaroori cheezein
- **Base case:** kahan rukna hai (pehla banda)
- **Recursive case:** chhoti problem ke liye khud ko call karna

\`\`\`python
def factorial(n):
    if n <= 1:                      # base case
        return 1
    return n * factorial(n - 1)     # recursive case

print(factorial(4))  # 24
\`\`\`

Yahan \`factorial(4)\` = 4 × 3 × 2 × 1 = **24**.

**Yaad rakho:** base case bhool gaye to function kabhi nahi rukega aur *stack overflow* aa jayega.`,
  },
  {
    label: "Ask in English",
    question: "Explain database normalization with a small example",
    savedAnswer: `## Database normalization

Normalization means organising tables so that **each fact is stored only once**. This avoids mistakes when data changes.

### The problem

| Student | Course | Teacher |
|---|---|---|
| Asha | DBMS | Dr. Rao |
| Vikram | DBMS | Dr. Rao |

If the DBMS teacher changes, you must edit every row. Miss one and the data disagrees with itself.

### The fix: split the table

- **Enrolments:** Student, Course
- **Courses:** Course, Teacher

Now the teacher's name lives in one row.

### Normal forms in one line each
- **1NF:** one value in each cell
- **2NF:** every column depends on the whole key
- **3NF:** non-key columns don't depend on each other

**Everyday example:** you save a friend's number once in your contacts, not again in every chat.`,
  },
  {
    label: "Ask in Hindi",
    question: "प्रकाश संश्लेषण क्या है? आसान भाषा में बताओ",
    savedAnswer: `## प्रकाश संश्लेषण (Photosynthesis)

यह वह प्रक्रिया है जिससे हरे पौधे **सूरज की रोशनी** से अपना भोजन बनाते हैं।

### क्या चाहिए?
- **पानी:** जड़ों से
- **कार्बन डाइऑक्साइड:** हवा से
- **सूर्य का प्रकाश:** ऊर्जा के लिए
- **क्लोरोफिल:** पत्तियों का हरा रंग, जो रोशनी पकड़ता है

### समीकरण

$$6CO_2 + 6H_2O \\rightarrow C_6H_{12}O_6 + 6O_2$$

**आसान उदाहरण:** पत्ती को एक रसोई समझो। पानी और कार्बन डाइऑक्साइड सामग्री हैं, धूप गैस का चूल्हा है, और ग्लूकोज़ तैयार खाना है। ऑक्सीजन बाहर निकलती है, जिससे हम साँस लेते हैं।`,
  },
];

const QUIZ: (QuizQuestion & AnswerKey)[] = [
  {
    q: "Which data structure works on the Last In, First Out (LIFO) rule?",
    options: ["Queue", "Stack", "Linked list", "Heap"],
    correct: 1,
    explanation: "Stack mein jo sabse last mein rakha, wahi pehle nikalta hai. Jaise plates ka dher.",
  },
  {
    q: "What is the worst-case time complexity of binary search on a sorted array of n items?",
    options: ["O(1)", "O(n)", "O(log n)", "O(n log n)"],
    correct: 2,
    explanation: "Har step mein array aadha ho jata hai, isliye sirf log n steps lagte hain.",
  },
  {
    q: "In a relational database, what does a foreign key do?",
    options: [
      "Encrypts a column",
      "Refers to a key in another table",
      "Makes every query faster",
      "Stores a backup of the row",
    ],
    correct: 1,
    explanation: "Foreign key ek table ki row ko doosri table ki key se jodta hai, taaki galat reference save na ho.",
  },
  {
    q: "Which condition is NOT required for a deadlock?",
    options: ["Mutual exclusion", "Hold and wait", "Circular wait", "Preemption"],
    correct: 3,
    explanation: "Deadlock ke liye NO preemption chahiye. Agar resource zabardasti wapas le sakte ho, to deadlock toot jata hai.",
  },
  {
    q: "Which transport protocol guarantees ordered, reliable delivery?",
    options: ["UDP", "IP", "TCP", "ICMP"],
    correct: 2,
    explanation: "TCP har packet ka acknowledgement leta hai aur order sahi rakhta hai. UDP fast hai par guarantee nahi deta.",
  },
];

/** A ready-made quiz, so trying it uses no AI and no database. */
export const DEMO_QUIZ: QuizAttempt = {
  id: "demo",
  quiz_date: "",
  subject: "Computer Science",
  topic: null,
  difficulty: "medium",
  questions: QUIZ.map(({ q, options }) => ({ q, options })),
  total: QUIZ.length,
  status: "in_progress",
  created_at: "",
};

export const DEMO_ANSWER_KEY: AnswerKey[] = QUIZ.map(({ correct, explanation }) => ({ correct, explanation }));

export const scoreDemoQuiz = (answers: (number | null)[]) =>
  DEMO_ANSWER_KEY.filter((k, i) => answers[i] === k.correct).length;
