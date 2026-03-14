/**
 * Quiz API Client
 * 
 * Frontend methods for communicating with backend quiz endpoints
 * Add this to services/api.ts as the `quizzes` property
 */

export const quizzesAPI = {
  /**
   * Generate a new quiz (teacher endpoint)
   */
  async generate(input: {
    courseId: string;
    topic: string;
    grade: string;
    difficulty: string;
    numQuestions?: number;
    title?: string;
    objectives?: string[];
  }) {
    const response = await fetch('/api/quizzes', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input)
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || 'Failed to generate quiz');
    }

    return response.json();
  },

  /**
   * List quizzes for a course
   */
  async listForCourse(courseId: string) {
    const response = await fetch(`/api/quizzes/course/${courseId}`);

    if (!response.ok) {
      throw new Error('Failed to load quizzes');
    }

    return response.json();
  },

  /**
   * Fetch quiz for student (no answer key)
   */
  async fetch(quizId: string) {
    const response = await fetch(`/api/quizzes/${quizId}`);

    if (!response.ok) {
      throw new Error('Quiz not found');
    }

    return response.json();
  },

  /**
   * Submit quiz answers for grading
   */
  async submit(
    quizId: string,
    data: { courseId: string; answers: Record<number, string> }
  ) {
    const response = await fetch(`/api/quizzes/${quizId}/submit`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || 'Failed to submit quiz');
    }

    return response.json();
  },

  /**
   * Get my attempts on a quiz
   */
  async getMyAttempts(quizId: string) {
    const response = await fetch(`/api/quizzes/${quizId}/my-attempts`);

    if (!response.ok) {
      throw new Error('Failed to load attempts');
    }

    return response.json();
  },

  /**
   * Publish quiz (teacher endpoint)
   */
  async publish(quizId: string) {
    const response = await fetch(`/api/quizzes/${quizId}/publish`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' }
    });

    if (!response.ok) {
      throw new Error('Failed to publish quiz');
    }

    return response.json();
  },

  /**
   * Archive quiz (teacher endpoint)
   */
  async archive(quizId: string) {
    const response = await fetch(`/api/quizzes/${quizId}/archive`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' }
    });

    if (!response.ok) {
      throw new Error('Failed to archive quiz');
    }

    return response.json();
  },

  /**
   * Delete quiz (teacher endpoint)
   */
  async delete(quizId: string) {
    const response = await fetch(`/api/quizzes/${quizId}`, {
      method: 'DELETE'
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || 'Failed to delete quiz');
    }
  },

  /**
   * Get class performance on quiz (teacher endpoint)
   */
  async getClassPerformance(quizId: string) {
    const response = await fetch(`/api/quizzes/${quizId}/class-performance`);

    if (!response.ok) {
      throw new Error('Failed to load class performance');
    }

    return response.json();
  }
};
