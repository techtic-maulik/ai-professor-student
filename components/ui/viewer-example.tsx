"use client"

import { useState } from "react"
import { VideoViewer } from "./video-viewer"
import { PDFViewer } from "./pdf-viewer"
import { PowerPointViewer } from "./powerpoint-viewer"
import { PowerPointViewerNutrient } from "./powerpoint-viewer-nutrient"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"

// Example anchor points data structure from bibliography API
const exampleAnchorPoints = [
  {
    _id: "6894b5a2b5dd17d19a110049",
    title: "Quiz at 5 seconds",
    description: "Test your knowledge about this topic",
    content_type: "VIDEO",
    content_reference: "12",
    timestamp_seconds: 5,
    page_number: 0,
    slide_number: 0,
    quiz_group: {
      _id: "6889b150bf6f481d6f98661c",
      subject: "Chapter 2: Confronter les distorsions cognitives de manière bienveillante",
      difficulty: "INTERMEDIATE",
      category: "Confronter les distorsions cognitives de manière bienveillante",
      quizzes: [
        {
          _id: "6889b169bf6f481d6f986633",
          question: "La confrontation bienveillante en TCC consiste à :",
          type: "SINGLE_SELECT",
          options: [
            "Réfuter immédiatement les croyances du patient",
            "Montrer au patient qu'il a tort",
            "Inviter le patient à explorer d'autres perspectives de façon empathique",
            "Imposer une nouvelle pensée plus rationnelle"
          ],
          answer: [],
          sequence: 1
        },
        {
          _id: "6889b176bf6f481d6f986644",
          question: "Lorsqu'un patient dit : « Si je fais une erreur, tout le monde va me rejeter. », comment pourriez-vous utiliser une confrontation bienveillante pour l'aider à remettre en question cette pensée ? (2-3 lignes)",
          type: "SCENARIO_BASED",
          options: [],
          answer: [],
          sequence: 2
        }
      ]
    }
  },
  {
    _id: "6894b5a2b5dd17d19a110050",
    title: "Quiz at 15 seconds",
    description: "Another quiz to test understanding",
    content_type: "VIDEO",
    content_reference: "12",
    timestamp_seconds: 15,
    page_number: 0,
    slide_number: 0,
    quiz_group: {
      _id: "6889b150bf6f481d6f98661d",
      subject: "Advanced Concepts",
      difficulty: "ADVANCED",
      category: "Advanced Learning",
      quizzes: [
        {
          _id: "6889b169bf6f481d6f986634",
          question: "What is the main benefit of this approach?",
          type: "SINGLE_SELECT",
          options: [
            "Faster results",
            "Better understanding",
            "More engagement",
            "All of the above"
          ],
          answer: [],
          sequence: 1
        }
      ]
    }
  }
]

const pdfAnchorPoints = [
  {
    _id: "6894b5a2b5dd17d19a110051",
    title: "Quiz on page 2",
    description: "Test your knowledge about page 2 content",
    content_type: "PDF",
    content_reference: "document.pdf",
    timestamp_seconds: 0,
    page_number: 2,
    slide_number: 0,
    quiz_group: {
      _id: "6889b150bf6f481d6f98661e",
      subject: "PDF Content Quiz",
      difficulty: "BEGINNER",
      category: "Document Understanding",
      quizzes: [
        {
          _id: "6889b169bf6f481d6f986635",
          question: "What is the main topic of page 2?",
          type: "SINGLE_SELECT",
          options: [
            "Introduction",
            "Methods",
            "Results",
            "Conclusion"
          ],
          answer: [],
          sequence: 1
        }
      ]
    }
  }
]

const powerpointAnchorPoints = [
  {
    _id: "6894b5a2b5dd17d19a110052",
    title: "Quiz on slide 3",
    description: "Test your knowledge about slide 3 content",
    content_type: "POWERPOINT",
    content_reference: "presentation.pptx",
    timestamp_seconds: 0,
    page_number: 0,
    slide_number: 3,
    quiz_group: {
      _id: "6889b150bf6f481d6f98661f",
      subject: "Presentation Quiz",
      difficulty: "INTERMEDIATE",
      category: "Presentation Understanding",
      quizzes: [
        {
          _id: "6889b169bf6f481d6f986636",
          question: "What key point is emphasized on slide 3?",
          type: "SINGLE_SELECT",
          options: [
            "Introduction",
            "Key findings",
            "Methodology",
            "Next steps"
          ],
          answer: [],
          sequence: 1
        }
      ]
    }
  }
]

export function ViewerExample() {
  const [activeTab, setActiveTab] = useState("video")

  const handleQuizComplete = () => {
    console.log("Quiz completed!")
  }

  return (
    <div className="container mx-auto p-6">
      <Card>
        <CardHeader>
          <CardTitle>Content Viewer with Anchor Points</CardTitle>
        </CardHeader>
        <CardContent>
          <Tabs value={activeTab} onValueChange={setActiveTab}>
            <TabsList className="grid w-full grid-cols-4">
              <TabsTrigger value="video">Video</TabsTrigger>
              <TabsTrigger value="pdf">PDF</TabsTrigger>
              <TabsTrigger value="powerpoint">PowerPoint</TabsTrigger>
              <TabsTrigger value="nutrient-ppt">Nutrient PPT</TabsTrigger>
            </TabsList>

            <TabsContent value="video" className="mt-6">
              <div className="space-y-4">
                <h3 className="text-lg font-semibold">Video Viewer</h3>
                <p className="text-sm text-gray-600">
                  This video has anchor points at 5 seconds and 15 seconds.
                  When you reach those timestamps, a quiz popup will appear.
                </p>
                <VideoViewer
                  videoUrl="https://sample-videos.com/zip/10/mp4/SampleVideo_1280x720_1mb.mp4"
                  title="Sample Video with Quizzes"
                  description="This video contains interactive quizzes at specific timestamps"
                  anchorPoints={exampleAnchorPoints}
                  onQuizComplete={handleQuizComplete}
                  className="w-full"
                />
              </div>
            </TabsContent>

            <TabsContent value="pdf" className="mt-6">
              <div className="space-y-4">
                <h3 className="text-lg font-semibold">PDF Viewer</h3>
                <p className="text-sm text-gray-600">
                  This PDF has an anchor point on page 2.
                  When you navigate to page 2, a quiz popup will appear.
                </p>
                <PDFViewer
                  pdfUrl="https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf"
                  title="Sample PDF with Quiz"
                  description="This PDF contains an interactive quiz on page 2"
                  anchorPoints={pdfAnchorPoints}
                  onQuizComplete={handleQuizComplete}
                  className="w-full"
                />
              </div>
            </TabsContent>

            <TabsContent value="powerpoint" className="mt-6">
              <div className="space-y-4">
                <h3 className="text-lg font-semibold">PowerPoint Viewer</h3>
                <p className="text-sm text-gray-600">
                  This PowerPoint has an anchor point on slide 3.
                  When you navigate to slide 3, a quiz popup will appear.
                </p>
                <PowerPointViewer
                  powerpointUrl="https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf"
                  title="Sample PowerPoint with Quiz"
                  description="This PowerPoint contains an interactive quiz on slide 3"
                  anchorPoints={powerpointAnchorPoints}
                  onQuizComplete={handleQuizComplete}
                  className="w-full"
                />
              </div>
            </TabsContent>

            <TabsContent value="nutrient-ppt" className="mt-6">
              <div className="space-y-4">
                <h3 className="text-lg font-semibold">Nutrient PowerPoint Viewer</h3>
                <p className="text-sm text-gray-600">
                  This PowerPoint viewer uses the Nutrient SDK for better animation support and direct slide navigation.
                  It has an anchor point on slide 3 with a quiz.
                </p>
                <PowerPointViewerNutrient
                  powerpointUrl="https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf"
                  title="Sample PowerPoint with Nutrient SDK"
                  description="This PowerPoint uses Nutrient SDK for better animation control and navigation"
                  anchorPoints={powerpointAnchorPoints}
                  onQuizComplete={handleQuizComplete}
                  className="w-full"
                />
              </div>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  )
}
