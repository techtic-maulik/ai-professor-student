"use client";

import { useState, useRef, useEffect } from "react";
import { QuizPopup } from "./quiz-popup";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Slider } from "@/components/ui/slider";
import {
  Download,
  Maximize2,
  Minimize2,
  Play,
  Pause,
  Volume2,
  VolumeX,
  SkipBack,
  SkipForward,
  Video,
  Loader2,
  AlertTriangle,
} from "lucide-react";
import { useTranslation } from "react-i18next";

interface QuizQuestion {
  _id: string;
  question: string;
  type: string;
  options: string[];
  answer: any[];
  sequence: number;
}

interface QuizGroup {
  _id: string;
  subject: string;
  difficulty: string;
  category: string;
  quizzes: QuizQuestion[];
}

interface AnchorPoint {
  _id: string;
  title: string;
  description: string;
  content_type: string;
  content_reference: string;
  timestamp_seconds?: number;
  page_number?: number;
  slide_number?: number;
  student_attempt_status?: string;
  is_mandatory?: boolean;
  quiz_group: QuizGroup;
}

interface VideoViewerProps {
  videoUrl: string;
  title?: string;
  description?: string;
  className?: string;
  anchorPoints?: AnchorPoint[];
  onQuizComplete?: () => void;
}

export function VideoViewer({
  videoUrl,
  title,
  description,
  className = "",
  anchorPoints = [],
  onQuizComplete,
}: VideoViewerProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(1);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showControls, setShowControls] = useState(true);
  const [isLoading, setIsLoading] = useState(true);
  const [isBuffering, setIsBuffering] = useState(false);
  const [bufferedRanges, setBufferedRanges] = useState<
    { start: number; end: number }[]
  >([]);
  const [showQuizPopup, setShowQuizPopup] = useState(false);
  const [currentQuiz, setCurrentQuiz] = useState<AnchorPoint | null>(null);
  const [processedQuizzes, setProcessedQuizzes] = useState<Set<string>>(
    new Set()
  );
  const [lastQuizTime, setLastQuizTime] = useState<number>(-1);
  const [videoError, setVideoError] = useState<string | null>(null);
  const [isSafari, setIsSafari] = useState(false);
  const { t } = useTranslation();

  // Set default title if none provided
  const displayTitle = title || t("video_viewer.video_content");

  // Detect Safari browser
  useEffect(() => {
    const userAgent = navigator.userAgent;
    const isSafariBrowser = /^((?!chrome|android).)*safari/i.test(userAgent);
    setIsSafari(isSafariBrowser);
    console.log("Browser detection:", { isSafari: isSafariBrowser, userAgent });
  }, []);

  // Reset processed quizzes when anchor points change
  useEffect(() => {
    console.log(
      "Video Viewer - Anchor points changed, resetting processed quizzes"
    );
    setProcessedQuizzes(new Set());
    setLastQuizTime(-1);
  }, [anchorPoints]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const handleTimeUpdate = () => {
      setCurrentTime(video.currentTime);

      // Check for anchor points - but only if we're not currently showing a quiz
      if (showQuizPopup) return;

      const currentTimeRounded = Math.floor(video.currentTime);

      // Find anchor point at current time
      const anchorPoint = anchorPoints.find((ap) => {
        if (!ap.timestamp_seconds) return false;
        const timeDiff = Math.abs(video.currentTime - ap.timestamp_seconds);
        return timeDiff < 1; // Within 1 second
      });

      if (anchorPoint) {
        const quizId = anchorPoint._id;
        const quizTime = anchorPoint.timestamp_seconds || 0;

        // Skip if already processed this quiz
        if (processedQuizzes.has(quizId)) {
          console.log(`Quiz ${quizId} already processed - skipping`);
          return;
        }

        // Skip if quiz is completed
        if (anchorPoint.student_attempt_status === "completed") {
          console.log(`Quiz ${quizId} already completed - skipping`);
          setProcessedQuizzes((prev) => new Set([...prev, quizId]));
          return;
        }

        // Skip if we just checked this timestamp recently
        if (Math.abs(lastQuizTime - quizTime) < 2) {
          return;
        }

        console.log(`Triggering quiz ${quizId} at timestamp ${quizTime}`);
        setLastQuizTime(quizTime);
        setProcessedQuizzes((prev) => new Set([...prev, quizId]));
        setCurrentQuiz(anchorPoint);
        setShowQuizPopup(true);
        video.pause();
      }
    };

    const handleDurationChange = () => {
      setDuration(video.duration);
      console.log("Video duration loaded:", video.duration);
    };

    const handlePlay = () => {
      setIsPlaying(true);
      console.log("Video started playing");
    };

    const handlePause = () => {
      setIsPlaying(false);
      console.log("Video paused");
    };

    const handleVolumeChange = () => setVolume(video.volume);

    const handleLoadedData = () => {
      setIsLoading(false);
      setVideoError(null);
      console.log("Video loaded successfully - loadeddata event");

      // Safari-specific: Check if video is actually ready to play
      if (isSafari) {
        console.log("Safari: Video loaded, readyState:", video.readyState);
        if (video.readyState >= 2) {
          console.log("Safari: Video is ready to play");
        } else {
          console.log("Safari: Video not ready yet, waiting for more data");
        }
      }
    };

    const handleCanPlay = () => {
      setIsBuffering(false);
      console.log("Video can play - canplay event");

      // Safari: Also mark as loaded when canplay fires
      if (isSafari && isLoading) {
        console.log("Safari: canplay event fired, marking as loaded");
        setIsLoading(false);
      }
    };

    const handleCanPlayThrough = () => {
      setIsBuffering(false);
      console.log("Video can play through - canplaythrough event");

      // Safari: Mark as loaded when canplaythrough fires
      if (isSafari && isLoading) {
        console.log("Safari: canplaythrough event fired, marking as loaded");
        setIsLoading(false);
      }
    };

    const handleWaiting = () => {
      setIsBuffering(true);
      console.log("Video waiting for data");
    };

    const handleSeeking = () => {
      setIsBuffering(true);
      console.log("Video seeking");
    };

    const handleSeeked = () => {
      setIsBuffering(false);
      console.log("Video seeked");
    };

    // Error handling
    const handleError = (event: Event) => {
      const target = event.target as HTMLVideoElement;
      const error = target.error;
      let errorMessage = "Unknown video error";

      if (error) {
        switch (error.code) {
          case MediaError.MEDIA_ERR_ABORTED:
            errorMessage = "Video playback was aborted";
            break;
          case MediaError.MEDIA_ERR_NETWORK:
            errorMessage = "Network error while loading video";
            break;
          case MediaError.MEDIA_ERR_DECODE:
            errorMessage = "Video decoding error - format may not be supported";
            break;
          case MediaError.MEDIA_ERR_SRC_NOT_SUPPORTED:
            errorMessage = "Video format not supported by this browser";
            break;
        }
      }

      console.error("Video error:", errorMessage, error);
      setVideoError(errorMessage);
      setIsLoading(false);
    };

    const handleProgress = () => {
      if (video.buffered.length > 0) {
        const ranges = [];
        for (let i = 0; i < video.buffered.length; i++) {
          ranges.push({
            start: video.buffered.start(i),
            end: video.buffered.end(i),
          });
        }
        setBufferedRanges(ranges);
      }
    };

    // Add loadstart event for debugging
    const handleLoadStart = () => {
      console.log("Video load started");
      setIsLoading(true);
    };

    video.addEventListener("loadstart", handleLoadStart);
    video.addEventListener("timeupdate", handleTimeUpdate);
    video.addEventListener("durationchange", handleDurationChange);
    video.addEventListener("play", handlePlay);
    video.addEventListener("pause", handlePause);
    video.addEventListener("volumechange", handleVolumeChange);
    video.addEventListener("loadeddata", handleLoadedData);
    video.addEventListener("canplay", handleCanPlay);
    video.addEventListener("canplaythrough", handleCanPlayThrough);
    video.addEventListener("waiting", handleWaiting);
    video.addEventListener("seeking", handleSeeking);
    video.addEventListener("seeked", handleSeeked);
    video.addEventListener("error", handleError);
    video.addEventListener("progress", handleProgress);

    // Safari-specific video attributes
    if (isSafari) {
      video.preload = "metadata";
      video.crossOrigin = "anonymous";
      video.playsInline = true;
      video.muted = true; // Safari often requires muted for autoplay
      video.controls = true; // Show native controls in Safari
      video.autoplay = false; // Disable autoplay in Safari
      setIsMuted(true);
      console.log("Applied Safari-specific video settings");
    } else {
      video.preload = "metadata";
      video.crossOrigin = "anonymous";
      video.playsInline = true;
      video.controls = false; // Hide native controls for custom controls
      video.autoplay = false;
    }

    return () => {
      video.removeEventListener("loadstart", handleLoadStart);
      video.removeEventListener("timeupdate", handleTimeUpdate);
      video.removeEventListener("durationchange", handleDurationChange);
      video.removeEventListener("play", handlePlay);
      video.removeEventListener("pause", handlePause);
      video.removeEventListener("volumechange", handleVolumeChange);
      video.removeEventListener("loadeddata", handleLoadedData);
      video.removeEventListener("canplay", handleCanPlay);
      video.removeEventListener("canplaythrough", handleCanPlayThrough);
      video.removeEventListener("waiting", handleWaiting);
      video.removeEventListener("seeking", handleSeeking);
      video.removeEventListener("seeked", handleSeeked);
      video.removeEventListener("error", handleError);
      video.removeEventListener("progress", handleProgress);
    };
  }, [anchorPoints, showQuizPopup, isSafari, videoUrl]);

  // Safari loading timeout to prevent infinite loading
  useEffect(() => {
    if (!isSafari || !isLoading) return;

    const loadingTimeout = setTimeout(() => {
      if (isLoading) {
        console.log(
          "Safari: Loading timeout reached, forcing loading state to false"
        );
        setIsLoading(false);
        setVideoError(
          "Safari: Video loading timeout. Try using native controls or reload."
        );
      }
    }, 10000); // 10 second timeout

    return () => clearTimeout(loadingTimeout);
  }, [isSafari, isLoading]);

  // Safari-specific: Check if video is actually ready and force loading state
  useEffect(() => {
    if (!isSafari || !videoRef.current || !isLoading) return;

    const checkVideoReady = () => {
      const video = videoRef.current;
      if (!video) return;

      // Check if video has loaded enough data to play
      if (video.readyState >= 2 || video.duration > 0) {
        console.log(
          "Safari: Video appears ready, forcing loading state to false"
        );
        console.log(
          "Safari: readyState:",
          video.readyState,
          "duration:",
          video.duration
        );
        setIsLoading(false);
      }
    };

    // Check immediately
    checkVideoReady();

    // Check again after a short delay
    const readyCheck = setTimeout(checkVideoReady, 3000);

    return () => clearTimeout(readyCheck);
  }, [isSafari, isLoading, videoRef.current]);

  const handlePlayPause = async () => {
    if (!videoRef.current) return;

    try {
      if (isPlaying) {
        videoRef.current.pause();
      } else {
        console.log("Attempting to play video...");

        if (isSafari) {
          console.log("Safari: User clicked play, attempting to play video");

          // Simple Safari play attempt
          try {
            const playPromise = videoRef.current.play();
            if (playPromise !== undefined) {
              await playPromise;
              console.log("Safari: Video play successful");
            }
          } catch (error) {
            throw new Error(
              "Safari: Video play failed. Try using the native controls."
            );
          }
        } else {
          // Non-Safari browsers
          const playPromise = videoRef.current.play();

          if (playPromise !== undefined) {
            await playPromise;
            console.log("Video play successful");
          }
        }
      }
    } catch (error) {
      console.error("Error playing video:", error);

      // Safari-specific error handling
      if (isSafari && error instanceof Error) {
        if (
          error.message.includes("autoplay") ||
          error.message.includes("user gesture")
        ) {
          setVideoError(
            "Safari requires user interaction. Click the play button or use native controls."
          );
        } else if (error.message.includes("Video play failed")) {
          setVideoError(
            "Use the native Safari video controls to play the video."
          );
        } else {
          setVideoError(`Safari playback error: ${error.message}`);
        }
      } else {
        setVideoError(
          `Video playback error: ${
            error instanceof Error ? error.message : "Unknown error"
          }`
        );
      }
    }
  };

  const handleMuteToggle = () => {
    if (!videoRef.current) return;
    videoRef.current.muted = !isMuted;
    setIsMuted(!isMuted);
  };

  const handleVolumeChange = (value: number[]) => {
    if (!videoRef.current) return;
    const newVolume = value[0];
    videoRef.current.volume = newVolume;
    setVolume(newVolume);
    setIsMuted(newVolume === 0);
  };

  const handleSeek = (value: number[]) => {
    if (!videoRef.current) return;
    const newTime = value[0];
    videoRef.current.currentTime = newTime;
    setCurrentTime(newTime);
  };

  const handleSkip = (seconds: number) => {
    if (!videoRef.current) return;
    const newTime = Math.max(
      0,
      Math.min(duration, videoRef.current.currentTime + seconds)
    );
    videoRef.current.currentTime = newTime;
  };

  const toggleFullscreen = () => {
    setIsFullscreen(!isFullscreen);
  };

  const handleDownload = () => {
    const link = document.createElement("a");
    link.href = videoUrl;
    link.download = displayTitle.replace(/\s+/g, "-").toLowerCase() + ".mp4";
    link.target = "_blank";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const formatTime = (time: number) => {
    if (isNaN(time)) return "0:00";
    const minutes = Math.floor(time / 60);
    const seconds = Math.floor(time % 60);
    return `${minutes}:${seconds.toString().padStart(2, "0")}`;
  };

  const getBufferedPercentage = () => {
    if (!duration || bufferedRanges.length === 0) return 0;
    const bufferedEnd = Math.max(...bufferedRanges.map((range) => range.end));
    return (bufferedEnd / duration) * 100;
  };

  const handleQuizComplete = () => {
    setShowQuizPopup(false);
    setCurrentQuiz(null);
    onQuizComplete?.();
  };

  // Reset quiz popup when anchor points change
  useEffect(() => {
    setShowQuizPopup(false);
    setCurrentQuiz(null);
  }, [anchorPoints]);

  return (
    <div
      className={`${
        isFullscreen ? "fixed inset-0 z-50 bg-black" : ""
      } ${className}`}
    >
      <Card
        className={`h-full ${
          isFullscreen ? "rounded-none border-0 bg-black" : ""
        }`}
      >
        {!isFullscreen && (
          <CardHeader className="pb-3">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 sm:gap-4">
              <div className="flex flex-col sm:flex-row sm:items-center space-y-2 sm:space-y-0 sm:space-x-3 w-full sm:w-auto">
                <div className="p-2 bg-blue-50 rounded-lg w-fit">
                  <Video className="w-5 h-5 text-blue-600" />
                </div>
                <div className="w-full sm:w-auto">
                  <CardTitle className="text-base sm:text-lg font-semibold text-gray-900">
                    {displayTitle}
                  </CardTitle>
                  {description?.split("\n").map((line, index) => (
                    <p
                      key={index}
                      className="text-xs sm:text-sm text-gray-500 mt-2"
                    >
                      {line}
                    </p>
                  ))}
                </div>
              </div>
              <div className="flex items-center justify-between sm:justify-end space-x-2 w-full sm:w-auto">
                <Badge
                  variant="secondary"
                  className="bg-blue-50 text-blue-700 border-blue-200 text-xs"
                >
                  {t("module_pages.video")}
                </Badge>
                {isSafari && (
                  <Badge
                    variant="outline"
                    className="text-xs border-orange-200 text-orange-700"
                  >
                    Safari
                  </Badge>
                )}
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleDownload}
                  className="w-8 h-8 sm:w-auto sm:h-auto p-0 sm:px-3 sm:py-2"
                >
                  <Download className="w-4 h-4" />
                </Button>
              </div>
            </div>
          </CardHeader>
        )}

        <CardContent className={`p-0 ${isFullscreen ? "h-full" : ""}`}>
          <div
            className={`relative bg-black group ${
              isFullscreen ? "h-full" : "h-[300px] sm:h-[400px]"
            } ${!isFullscreen ? "rounded-b-lg" : ""} overflow-hidden`}
            onMouseEnter={() => setShowControls(true)}
            onMouseLeave={() => setShowControls(false)}
          >
            {/* Video Error Display */}
            {videoError && (
              <div className="absolute inset-0 flex items-center justify-center bg-black/90 backdrop-blur-sm z-20">
                <div className="text-center text-white p-6 max-w-md">
                  <AlertTriangle className="w-12 h-12 text-red-400 mx-auto mb-4" />
                  <h3 className="text-lg font-semibold mb-2">
                    Video Loading Error
                  </h3>
                  <p className="text-sm text-gray-300 mb-4">{videoError}</p>

                  {/* Safari-specific help */}
                  {isSafari && (
                    <div className="text-xs text-yellow-300 bg-yellow-900/20 p-3 rounded mb-4">
                      <p className="font-semibold mb-2">
                        Safari Video Requirements:
                      </p>
                      <ul className="text-left space-y-1">
                        <li>• Videos must be served over HTTPS</li>
                        <li>• MP4 format with H.264 codec is recommended</li>
                        <li>• External videos may have CORS restrictions</li>
                        <li>• Local videos work best in Safari</li>
                        <li>• Use native Safari video controls</li>
                      </ul>
                    </div>
                  )}

                  <Button
                    onClick={() => {
                      setVideoError(null);
                      setIsLoading(true);
                      // Reload video
                      if (videoRef.current) {
                        videoRef.current.load();
                      }
                    }}
                    className="mt-4"
                  >
                    Retry
                  </Button>
                </div>
              </div>
            )}

            <video
              ref={videoRef}
              className="w-full h-full object-contain"
              src={videoUrl}
              muted={isMuted}
              preload="metadata"
              crossOrigin="anonymous"
              playsInline
              controls={isSafari} // Show native controls in Safari for better compatibility
            />

            {/* Loading/Buffering Overlay */}
            {(isLoading || isBuffering) && !videoError && (
              <div className="absolute inset-0 flex items-center justify-center bg-black/50 backdrop-blur-sm">
                <div className="text-center text-white">
                  <Loader2 className="w-8 h-8 animate-spin mx-auto mb-2" />
                  <p className="text-sm">
                    {isLoading
                      ? t("video_viewer.loading_video")
                      : t("video_viewer.buffering")}
                  </p>
                  {!isLoading && (
                    <p className="text-xs text-white/70 mt-1">
                      {t("video_viewer.buffered_percentage", {
                        percentage: getBufferedPercentage().toFixed(0),
                      })}
                    </p>
                  )}
                </div>
              </div>
            )}

            {/* Play Button Overlay - Hide in Safari when native controls are shown */}
            {!isPlaying &&
              !isLoading &&
              !isBuffering &&
              !videoError &&
              !isSafari && (
                <div className="absolute inset-0 flex items-center justify-center">
                  <Button
                    size="lg"
                    onClick={handlePlayPause}
                    className="bg-white/90 hover:bg-white text-black rounded-full w-16 h-16 shadow-lg transition-all duration-200 hover:scale-105"
                  >
                    <Play className="w-8 h-8 ml-1" />
                  </Button>
                </div>
              )}

            {/* Custom Controls Overlay - Hide in Safari when native controls are shown */}
            {!isSafari && (
              <div
                className={`absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent p-4 transition-opacity duration-300 ${
                  showControls || !isPlaying ? "opacity-100" : "opacity-0"
                }`}
              >
                {/* Progress Bar with Buffer Indicator */}
                <div className="mb-4 relative">
                  {/* Buffer Progress */}
                  <div className="absolute inset-0 bg-white/20 rounded-full h-1">
                    <div
                      className="bg-white/40 h-full rounded-full transition-all duration-300"
                      style={{ width: `${getBufferedPercentage()}%` }}
                    />
                  </div>

                  {/* Main Progress Slider */}
                  <Slider
                    value={[currentTime]}
                    max={duration || 100}
                    step={0.1}
                    onValueChange={handleSeek}
                    className="w-full relative z-10"
                  />

                  <div className="flex justify-between text-xs text-white/80 mt-1">
                    <span>{formatTime(currentTime)}</span>
                    <span>{formatTime(duration)}</span>
                  </div>
                </div>

                {/* Control Buttons */}
                <div className="flex flex-col sm:flex-row items-center justify-between gap-2 sm:gap-0">
                  <div className="flex items-center justify-center sm:justify-start space-x-2 w-full sm:w-auto">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleSkip(-10)}
                      className="text-white hover:bg-white/20 transition-colors"
                      disabled={isBuffering}
                      title={t("video_viewer.skip_back")}
                    >
                      <SkipBack className="w-4 h-4" />
                    </Button>

                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={handlePlayPause}
                      className="text-white hover:bg-white/20 transition-colors"
                      disabled={isLoading}
                      title={
                        isPlaying
                          ? t("video_viewer.pause")
                          : t("video_viewer.play")
                      }
                    >
                      {isBuffering ? (
                        <Loader2 className="w-5 h-5 animate-spin" />
                      ) : isPlaying ? (
                        <Pause className="w-5 h-5" />
                      ) : (
                        <Play className="w-5 h-5" />
                      )}
                    </Button>

                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleSkip(10)}
                      className="text-white hover:bg-white/20 transition-colors"
                      disabled={isBuffering}
                      title={t("video_viewer.skip_forward")}
                    >
                      <SkipForward className="w-4 h-4" />
                    </Button>

                    <div className="hidden sm:flex items-center space-x-2 ml-4">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={handleMuteToggle}
                        className="text-white hover:bg-white/20 transition-colors"
                        title={
                          isMuted
                            ? t("video_viewer.unmute")
                            : t("video_viewer.mute")
                        }
                      >
                        {isMuted ? (
                          <VolumeX className="w-4 h-4" />
                        ) : (
                          <Volume2 className="w-4 h-4" />
                        )}
                      </Button>

                      <div className="w-20">
                        <Slider
                          value={[isMuted ? 0 : volume]}
                          max={1}
                          step={0.1}
                          onValueChange={handleVolumeChange}
                          className="w-full"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center space-x-2 w-full sm:w-auto justify-center sm:justify-end">
                    <div className="flex sm:hidden items-center space-x-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={handleMuteToggle}
                        className="text-white hover:bg-white/20 transition-colors"
                        title={
                          isMuted
                            ? t("video_viewer.unmute")
                            : t("video_viewer.mute")
                        }
                      >
                        {isMuted ? (
                          <VolumeX className="w-4 h-4" />
                        ) : (
                          <Volume2 className="w-4 h-4" />
                        )}
                      </Button>
                    </div>

                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={toggleFullscreen}
                      className="text-white hover:bg-white/20 transition-colors"
                      title={
                        isFullscreen
                          ? t("video_viewer.exit_fullscreen")
                          : t("video_viewer.fullscreen")
                      }
                    >
                      {isFullscreen ? (
                        <Minimize2 className="w-4 h-4" />
                      ) : (
                        <Maximize2 className="w-4 h-4" />
                      )}
                    </Button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Quiz Popup */}
      {currentQuiz && (
        <>
          <QuizPopup
            isOpen={showQuizPopup}
            onClose={() => setShowQuizPopup(false)}
            onComplete={handleQuizComplete}
            anchorPoint={currentQuiz}
          />
        </>
      )}
    </div>
  );
}
