import { generateContent, generateEmbedding } from "./ai";
import { db } from "../lib/firebase";
import { collection, addDoc, serverTimestamp, doc, updateDoc, query, where, getDocs } from "firebase/firestore";

export interface AgentContext {
  userId: string;
  projectId: string;
  taskId: string;
  executionId: string;
}

export const logToExecution = async (executionId: string, message: string, level: string = "info") => {
  await addDoc(collection(db, `executions/${executionId}/logs`), {
    message,
    level,
    createdAt: serverTimestamp(),
  });
};

export const orchestrate = async (request: string, context: AgentContext) => {
  const { executionId } = context;
  
  try {
    // 1. Planner Phase
    await logToExecution(executionId, "Planner Agent: Analyzing request and creating plan...");
    const planResponse = await generateContent(
      `Request: ${request}\n\nTask: Break this request into a logical sequence of steps for an AI agent to execute. Return a JSON list of steps.`,
      "You are a master Planner Agent. You divide complex tasks into clear, executable sub-tasks.",
      true
    );
    const steps = planResponse.json?.steps || planResponse.json || [];
    await logToExecution(executionId, `Plan created with ${steps.length} steps.`);

    let finalOutput = "";

    // 2. Execution & Review Phase
    for (let i = 0; i < steps.length; i++) {
      const step = steps[i];
      await logToExecution(executionId, `Step ${i + 1}: ${step.description || step}`);

      // Memory Search (Simulated simple search for now)
      // In a real app, we'd do vector search here
      
      const executionResponse = await generateContent(
        `Step: ${step.description || step}\nPrevious context: ${finalOutput}`,
        "You are an Executor Agent. You perform sub-tasks accurately based on the plan.",
        false
      );
      
      const reviewerResponse = await generateContent(
        `Task: ${step.description || step}\nResult: ${executionResponse.text}\n\nEvaluate the result. Is it correct? Return JSON { "status": "approved" | "rejected", "feedback": "..." }`,
        "You are a Reviewer Agent. You ensure the quality and accuracy of the Executor's output.",
        true
      );

      if (reviewerResponse.json?.status === "rejected") {
        await logToExecution(executionId, `Step ${i + 1} rejected: ${reviewerResponse.json.feedback}`, "warning");
        // Simple retry logic
        const retryResponse = await generateContent(
          `Step: ${step.description || step}\nFeedback: ${reviewerResponse.json.feedback}\nPrevious attempt: ${executionResponse.text}`,
          "You are an Executor Agent. Please retry this task incorporating the feedback provided.",
          false
        );
        finalOutput += `\nStep ${i+1}: ${retryResponse.text}`;
      } else {
        await logToExecution(executionId, `Step ${i + 1} approved.`);
        finalOutput += `\nStep ${i+1}: ${executionResponse.text}`;
      }
    }

    // 3. Memory Phase
    await logToExecution(executionId, "Memory Agent: Saving key takeaways for long-term learning...");
    // Future: generateEmbedding(finalOutput) and save to 'memories' collection
    
    // 4. Finalize
    await updateDoc(doc(db, "executions", executionId), {
      status: "completed",
      result: finalOutput,
      completedAt: serverTimestamp(),
    });
    await logToExecution(executionId, "Execution completed successfully.");

  } catch (error) {
    console.error("Orchestration error:", error);
    await updateDoc(doc(db, "executions", executionId), {
      status: "failed",
      error: (error as Error).message,
    });
    await logToExecution(executionId, `Execution failed: ${(error as Error).message}`, "error");
  }
};
