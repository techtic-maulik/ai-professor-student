"use client"

import { useState } from "react"
import { VideoViewer } from "./video-viewer"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"

// Test anchor points data
const testAnchorPoints = [
  {
    _id: "test-1",
    title: "Quiz at 5 seconds",
    description: "Test your knowledge about this topic",
    content_type: "VIDEO",
    content_reference: "test-video",
    timestamp_seconds: 5,
    page_number: 0,
    slide_number: 0,
    quiz_group: {
      _id: "quiz-group-1",
      subject: "Test Quiz",
      difficulty: "INTERMEDIATE",
      category: "Testing",
      quizzes: [
        {
          _id: "quiz-1",
          question: "What is the main topic of this video?",
          type: "SINGLE_SELECT",
          options: [
            "Option A",
            "Option B",
            "Option C",
            "Option D"
          ],
          answer: [],
          sequence: 1
        }
      ]
    }
  },
  {
    _id: "test-2",
    title: "Quiz at 10 seconds",
    description: "Another test quiz",
    content_type: "VIDEO",
    content_reference: "test-video",
    timestamp_seconds: 10,
    page_number: 0,
    slide_number: 0,
    quiz_group: {
      _id: "quiz-group-2",
      subject: "Second Quiz",
      difficulty: "ADVANCED",
      category: "Testing",
      quizzes: [
        {
          _id: "quiz-2",
          question: "What is the second question?",
          type: "SINGLE_SELECT",
          options: [
            "Answer 1",
            "Answer 2",
            "Answer 3",
            "Answer 4"
          ],
          answer: [],
          sequence: 1
        }
      ]
    }
  }
]

export function VideoTest() {
  const [quizCompleted, setQuizCompleted] = useState(false)

  const handleQuizComplete = () => {
    console.log("Quiz completed!")
    setQuizCompleted(true)
    setTimeout(() => setQuizCompleted(false), 2000)
  }

  return (
    <div className="container mx-auto p-6">
      <Card>
        <CardHeader>
          <CardTitle>Video Viewer Test with Anchor Points</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="text-sm text-gray-600">
            <p>This test video has anchor points at:</p>
            <ul className="list-disc list-inside mt-2">
              <li>5 seconds - First quiz</li>
              <li>10 seconds - Second quiz</li>
            </ul>
            <p className="mt-2">Watch the video and the quizzes should appear at those timestamps.</p>
          </div>

          {quizCompleted && (
            <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
              <p className="text-green-800">✅ Quiz completed! You can continue watching.</p>
            </div>
          )}

          <VideoViewer
            videoUrl="https://sample-videos.com/zip/10/mp4/SampleVideo_1280x720_1mb.mp4"
            title="Test Video with Anchor Points"
            description="This video has quizzes at 5 and 10 seconds"
            anchorPoints={testAnchorPoints}
            onQuizComplete={handleQuizComplete}
            className="w-full"
          />

          <div className="mt-4 p-4 bg-blue-50 border border-blue-200 rounded-lg">
            <h3 className="font-semibold text-blue-800 mb-2">Debug Information:</h3>
            <div className="text-sm text-blue-700">
              <p>• Check browser console for debug logs</p>
              <p>• Anchor points: {testAnchorPoints.length}</p>
              <p>• Timestamps: {testAnchorPoints.map(ap => ap.timestamp_seconds).join(", ")} seconds</p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
