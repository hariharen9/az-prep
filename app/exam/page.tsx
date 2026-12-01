import { getAllQuestions } from "@/lib/content";
import { ExamClient } from "@/components/ExamClient";

export const metadata = {
  title: "Exam Simulator — AZ-104 Academy",
};

export default function ExamPage() {
  const questions = getAllQuestions();
  return <ExamClient questions={questions} />;
}
