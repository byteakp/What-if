"use client"

import type React from "react"
import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { v4 as uuidv4 } from "uuid"

interface StoryBranch {
  question: string
  content: string[]
  currentParagraph: number
  isStreaming: boolean
  isComplete: boolean
}

export default function WhatIfMachine() {
  const [sessionId, setSessionId] = useState("")
  const [conversation, setConversation] = useState<Array<{ type: "user" | "ai"; text: string }>>([])

  const [question, setQuestion] = useState("")
  const [isGenerating, setIsGenerating] = useState(false)
  const [hasGenerated, setHasGenerated] = useState(false)
  const [storyBranches, setStoryBranches] = useState<StoryBranch[]>([])
  const [showTransition, setShowTransition] = useState(false)
  const [branchQuestion, setBranchQuestion] = useState("")
  const [showBranchInput, setShowBranchInput] = useState(false)
  const [showInfoModal, setShowInfoModal] = useState(false)

  useEffect(() => {
    setSessionId(uuidv4())
  }, [])

  const sampleStoryParagraphs = [
    "In a world where your question became reality, extraordinary things began to unfold...",
    "The morning sun cast long shadows across the transformed landscape, where the impossible had become mundane and the ordinary had vanished like morning mist. People walked through streets that defied the laws of physics, their footsteps creating ripples in the air that sang with forgotten melodies.",
    "Children played games that rewrote the rules of time itself, laughing as they chased butterflies made of pure light through gardens where flowers bloomed in reverse, their petals falling upward into a sky painted with colors that had no names.",
    "In this reality, every choice echoed through dimensions unseen, creating cascades of possibility that danced on the edge of comprehension. The very air hummed with potential, thick with the weight of dreams made manifest and fears transformed into stepping stones toward something greater.",
    "And in the center of it all, a single question lingered—the same question that had started this magnificent transformation, now pulsing like a heartbeat through the fabric of existence itself.",
  ]

  const branchStoryParagraphs = [
    "But then, something shifted in the fabric of this reality...",
    "The new question rippled through the transformed world like a stone cast into still water, creating waves of change that touched every corner of existence. What had been certain became fluid, what had been impossible became inevitable.",
    "The children stopped their games of light and time, their eyes wide with wonder as they witnessed the world reshaping itself around this new possibility. The butterflies of pure light began to sing, their melodies weaving new patterns in the air.",
    "And so the story continued, branching into infinite possibilities, each question opening doorways to realities yet unexplored, each answer becoming the seed of a thousand new dreams.",
  ]

  const currentBranch = storyBranches[storyBranches.length - 1]

  useEffect(() => {
    if (currentBranch?.isStreaming && currentBranch.currentParagraph < currentBranch.content.length) {
      const timer = setTimeout(() => {
        setStoryBranches((prev) => {
          const updated = [...prev]
          const lastBranch = updated[updated.length - 1]
          lastBranch.currentParagraph += 1
          lastBranch.isComplete = lastBranch.currentParagraph >= lastBranch.content.length
          lastBranch.isStreaming = lastBranch.currentParagraph < lastBranch.content.length
          return updated
        })
      }, 1500)

      return () => clearTimeout(timer)
    }
  }, [currentBranch?.isStreaming, currentBranch?.currentParagraph])

  const handleGenerate = async () => {
    if (!question.trim()) return

    setIsGenerating(true)
    setShowTransition(true)

    const newConversation = [...conversation, { type: "user" as const, text: question }]
    setConversation(newConversation)

    try {
      const apiUrl = `${process.env.NEXT_PUBLIC_API_URL}/api/v1/what-if/`
      console.log("[v0] Making API request to:", apiUrl)
      console.log("[v0] Request payload:", { prompt: question, session_id: sessionId })

      const controller = new AbortController()
      const timeoutId = setTimeout(() => controller.abort(), 30000) // 30 second timeout

      const response = await fetch(apiUrl, {
        method: "POST",
        mode: "cors",
        credentials: "omit",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({
          prompt: question,
          session_id: sessionId,
        }),
        signal: controller.signal,
      })

      clearTimeout(timeoutId)
      console.log("[v0] Response status:", response.status)
      console.log("[v0] Response headers:", Object.fromEntries(response.headers.entries()))

      if (!response.ok) {
        const errorText = await response.text()
        console.log("[v0] Error response body:", errorText)
        throw new Error(`HTTP error! status: ${response.status}, message: ${errorText}`)
      }

      const data = await response.json()
      console.log("[v0] Response data:", data)

      const updatedConversation = [...newConversation, { type: "ai" as const, text: data.scenario }]
      setConversation(updatedConversation)

      const paragraphs = data.scenario.split("\n\n").filter((p) => p.trim())

      setStoryBranches([
        {
          question,
          content: paragraphs,
          currentParagraph: 0,
          isStreaming: true,
          isComplete: false,
        },
      ])
    } catch (error) {
      console.error("[v0] Failed to fetch scenario:", error)

      let errorMessage = "Sorry, I had trouble imagining that. Please try again."

      if (error instanceof Error) {
        if (error.name === "AbortError") {
          errorMessage = "The request timed out. Please try again."
        } else if (error.message.includes("CORS")) {
          errorMessage = "There was a connection issue. Please try again in a moment."
        } else if (error.message.includes("Failed to fetch")) {
          errorMessage = "Unable to connect to the story service. Please check your internet connection and try again."
        }
      }

      setConversation([...newConversation, { type: "ai" as const, text: errorMessage }])
      setStoryBranches([
        {
          question,
          content: [errorMessage],
          currentParagraph: 0,
          isStreaming: true,
          isComplete: false,
        },
      ])
    } finally {
      setIsGenerating(false)
      setHasGenerated(true)
    }
  }

  const handleBranchGenerate = async () => {
    if (!branchQuestion.trim()) return

    setIsGenerating(true)
    setShowBranchInput(false)

    const newConversation = [...conversation, { type: "user" as const, text: branchQuestion }]
    setConversation(newConversation)

    try {
      const apiUrl = `${process.env.NEXT_PUBLIC_API_URL}/api/v1/what-if/`
      console.log("[v0] Making branch API request to:", apiUrl)
      console.log("[v0] Branch request payload:", { prompt: branchQuestion, session_id: sessionId })

      const controller = new AbortController()
      const timeoutId = setTimeout(() => controller.abort(), 30000)

      const response = await fetch(apiUrl, {
        method: "POST",
        mode: "cors",
        credentials: "omit",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({
          prompt: branchQuestion,
          session_id: sessionId,
        }),
        signal: controller.signal,
      })

      clearTimeout(timeoutId)
      console.log("[v0] Branch response status:", response.status)

      if (!response.ok) {
        const errorText = await response.text()
        console.log("[v0] Branch error response body:", errorText)
        throw new Error(`HTTP error! status: ${response.status}, message: ${errorText}`)
      }

      const data = await response.json()
      console.log("[v0] Branch response data:", data)

      const updatedConversation = [...newConversation, { type: "ai" as const, text: data.scenario }]
      setConversation(updatedConversation)

      const paragraphs = data.scenario.split("\n\n").filter((p) => p.trim())

      setStoryBranches((prev) => [
        ...prev,
        {
          question: branchQuestion,
          content: paragraphs,
          currentParagraph: 0,
          isStreaming: true,
          isComplete: false,
        },
      ])
    } catch (error) {
      console.error("[v0] Failed to fetch branch scenario:", error)

      let errorMessage = "Sorry, I had trouble continuing that story. Please try again."

      if (error instanceof Error) {
        if (error.name === "AbortError") {
          errorMessage = "The request timed out. Please try again."
        } else if (error.message.includes("Failed to fetch")) {
          errorMessage = "Unable to connect to the story service. Please check your internet connection and try again."
        }
      }

      setConversation([...newConversation, { type: "ai" as const, text: errorMessage }])
      setStoryBranches((prev) => [
        ...prev,
        {
          question: branchQuestion,
          content: [errorMessage],
          currentParagraph: 0,
          isStreaming: true,
          isComplete: false,
        },
      ])
    } finally {
      setBranchQuestion("")
      setIsGenerating(false)
    }
  }

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault()
      handleGenerate()
    }
  }

  const handleBranchKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault()
      handleBranchGenerate()
    }
  }

  const handleNewQuestion = () => {
    setQuestion("")
    setHasGenerated(false)
    setStoryBranches([])
    setShowTransition(false)
    setBranchQuestion("")
    setShowBranchInput(false)
    setConversation([])
    setSessionId(uuidv4())
  }

  return (
    <div className="min-h-screen bg-background">
      <button
        onClick={() => setShowInfoModal(true)}
        className="fixed top-6 right-6 z-50 w-10 h-10 rounded-full bg-secondary hover:bg-secondary/80 
                   border border-border flex items-center justify-center transition-all duration-300
                   hover:shadow-lg hover:scale-105 active:scale-95"
        aria-label="About this project"
      >
        <svg className="w-5 h-5 text-muted-foreground" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <circle cx="12" cy="12" r="10" />
          <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3" />
          <path d="M12 17h.01" />
        </svg>
      </button>

      {showInfoModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setShowInfoModal(false)} />
          <div className="relative bg-background border border-border rounded-lg p-6 max-w-md w-full shadow-xl animate-fade-in">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-ui text-xl font-semibold text-foreground">About The "What If" Machine</h2>
              <button
                onClick={() => setShowInfoModal(false)}
                className="w-8 h-8 rounded-full hover:bg-secondary flex items-center justify-center transition-colors"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <div className="space-y-4 text-sm text-muted-foreground">
              <p>
                Built to explore infinite possibilities through AI-powered storytelling. Ask "what if" and watch as
                alternate realities unfold before your eyes.
              </p>

              <div>
                <h3 className="font-ui font-medium text-foreground mb-2">Tech Stack</h3>
                <ul className="space-y-1 text-xs">
                  <li>• Next.js - Frontend framework</li>
                  <li>• FastAPI - Backend API</li>
                  <li>• Groq - AI language model</li>
                  <li>• Pinecone - Vector database</li>
                </ul>
              </div>

              <div>
                <h3 className="font-ui font-medium text-foreground mb-2">Connect</h3>
                <div className="flex flex-col space-y-2 text-xs">
                  <a
                    href="https://amanpandey-six.vercel.app/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-primary hover:text-primary/80 transition-colors"
                  >
                    Portfolio →
                  </a>
                  <a
                    href="https://www.linkedin.com/in/amanxxpandey/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-primary hover:text-primary/80 transition-colors"
                  >
                    LinkedIn →
                  </a>
                  <a
                    href="https://github.com/byteakp"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-primary hover:text-primary/80 transition-colors"
                  >
                    GitHub →
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {!hasGenerated ? (
        <div
          className={`flex items-center justify-center min-h-screen p-6 transition-all duration-700 ease-out ${showTransition ? "transform -translate-y-1/2 opacity-50" : ""}`}
        >
          <div className="w-full max-w-2xl">
            <div className="text-center space-y-8">
              <h1 className="font-ui text-4xl md:text-5xl font-light text-foreground tracking-wide">
                The "What If" Machine
              </h1>

              <div className="space-y-6">
                <div className="relative">
                  <textarea
                    value={question}
                    onChange={(e) => setQuestion(e.target.value)}
                    onKeyPress={handleKeyPress}
                    placeholder="What if..."
                    className="w-full h-32 px-6 py-4 bg-input border border-border rounded-lg 
                             font-ui text-lg text-foreground placeholder:text-muted-foreground
                             focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent
                             resize-none transition-all duration-300 ease-out
                             hover:shadow-lg focus:shadow-xl"
                    disabled={isGenerating}
                  />

                  {isGenerating && (
                    <div className="absolute inset-0 flex items-center justify-center bg-input/80 rounded-lg">
                      <div className="relative">
                        <div className="w-12 h-12 border-2 border-primary/30 rounded-full"></div>
                        <div className="absolute inset-0 w-12 h-12 border-2 border-primary border-t-transparent rounded-full animate-spin"></div>
                      </div>
                    </div>
                  )}
                </div>

                <Button
                  onClick={handleGenerate}
                  disabled={!question.trim() || isGenerating}
                  className="px-8 py-3 bg-primary hover:bg-primary/90 text-primary-foreground
                           font-ui text-lg font-medium rounded-lg transition-all duration-300
                           hover:shadow-lg hover:scale-105 active:scale-95
                           disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100"
                >
                  {isGenerating ? "Imagining..." : "Generate"}
                </Button>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="animate-fade-in">
          <div className="sticky top-0 bg-background/95 backdrop-blur-sm border-b border-border z-10">
            <div className="max-w-4xl mx-auto px-6 py-4">
              <div className="flex items-center justify-between">
                <div className="flex-1">
                  <div className="flex items-center space-x-2 text-sm text-muted-foreground">
                    {conversation
                      .filter((message) => message.type === "user")
                      .map((message, index, userMessages) => (
                        <div key={index} className="flex items-center space-x-2">
                          <span className="italic">"{message.text}"</span>
                          {index < userMessages.length - 1 && <span className="text-primary">→</span>}
                        </div>
                      ))}
                  </div>
                </div>
                <Button
                  onClick={handleNewQuestion}
                  variant="ghost"
                  className="font-ui text-sm text-muted-foreground hover:text-foreground"
                >
                  New Question
                </Button>
              </div>
            </div>
          </div>

          <div className="max-w-4xl mx-auto px-6 py-12">
            <div className="prose prose-lg max-w-none">
              <div className="font-story text-lg leading-relaxed text-foreground space-y-8">
                {storyBranches.map((branch, branchIndex) => (
                  <div key={branchIndex} className="space-y-6">
                    {branchIndex > 0 && (
                      <div className="flex items-center space-x-4 py-6">
                        <div className="flex-1 h-px bg-border"></div>
                        <div className="flex items-center space-x-2">
                          <div className="w-2 h-2 bg-primary rounded-full"></div>
                          <div className="w-2 h-2 bg-primary rounded-full"></div>
                          <div className="w-2 h-2 bg-primary rounded-full"></div>
                        </div>
                        <div className="flex-1 h-px bg-border"></div>
                      </div>
                    )}

                    {branch.content.slice(0, branch.currentParagraph + 1).map((paragraph, index) => (
                      <p key={`${branchIndex}-${index}`} className="animate-fade-in">
                        {paragraph}
                      </p>
                    ))}

                    {branch.isStreaming && branchIndex === storyBranches.length - 1 && (
                      <div className="flex items-center space-x-2 py-4">
                        <div className="flex space-x-1">
                          <div className="w-2 h-2 bg-primary rounded-full animate-pulse"></div>
                          <div
                            className="w-2 h-2 bg-primary rounded-full animate-pulse"
                            style={{ animationDelay: "0.2s" }}
                          ></div>
                          <div
                            className="w-2 h-2 bg-primary rounded-full animate-pulse"
                            style={{ animationDelay: "0.4s" }}
                          ></div>
                        </div>
                        <span className="font-ui text-sm text-muted-foreground italic">The story continues...</span>
                      </div>
                    )}
                  </div>
                ))}
              </div>

              {currentBranch?.isComplete && (
                <div className="mt-12 pt-8 border-t border-border">
                  {!showBranchInput ? (
                    <div className="text-center animate-fade-in">
                      <button
                        onClick={() => setShowBranchInput(true)}
                        className="inline-flex items-center space-x-3 px-6 py-3 rounded-lg
                                 bg-secondary hover:bg-secondary/80 transition-all duration-300
                                 hover:shadow-lg hover:scale-105 active:scale-95"
                      >
                        <div className="w-2 h-2 bg-primary rounded-full animate-pulse"></div>
                        <span className="font-ui text-muted-foreground italic">And what if...?</span>
                        <div
                          className="w-2 h-2 bg-primary rounded-full animate-pulse"
                          style={{ animationDelay: "0.5s" }}
                        ></div>
                      </button>
                    </div>
                  ) : (
                    <div className="max-w-2xl mx-auto space-y-4 animate-fade-in">
                      <div className="relative">
                        <textarea
                          value={branchQuestion}
                          onChange={(e) => setBranchQuestion(e.target.value)}
                          onKeyPress={handleBranchKeyPress}
                          placeholder="And what if..."
                          className="w-full h-24 px-4 py-3 bg-input border border-border rounded-lg 
                                   font-ui text-base text-foreground placeholder:text-muted-foreground
                                   focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent
                                   resize-none transition-all duration-300 ease-out"
                          disabled={isGenerating}
                          autoFocus
                        />

                        {isGenerating && (
                          <div className="absolute inset-0 flex items-center justify-center bg-input/80 rounded-lg">
                            <div className="relative">
                              <div className="w-8 h-8 border-2 border-primary/30 rounded-full"></div>
                              <div className="absolute inset-0 w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin"></div>
                            </div>
                          </div>
                        )}
                      </div>

                      <div className="flex items-center justify-center space-x-3">
                        <Button
                          onClick={() => setShowBranchInput(false)}
                          variant="ghost"
                          className="font-ui text-sm"
                          disabled={isGenerating}
                        >
                          Cancel
                        </Button>
                        <Button
                          onClick={handleBranchGenerate}
                          disabled={!branchQuestion.trim() || isGenerating}
                          className="px-6 py-2 bg-primary hover:bg-primary/90 text-primary-foreground
                                   font-ui font-medium rounded-lg transition-all duration-300
                                   hover:shadow-lg hover:scale-105 active:scale-95
                                   disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100"
                        >
                          {isGenerating ? "Imagining..." : "Continue"}
                        </Button>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
