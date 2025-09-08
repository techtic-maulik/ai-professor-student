"use client";

import { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { X, Send } from "lucide-react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import {
  communityService,
  Discussion,
  UpdateDiscussionRequest,
} from "@/services/community.service";

interface EditDiscussionProps {
  discussion: Discussion | null;
  isOpen: boolean;
  onClose: () => void;
  onDiscussionUpdated: (updatedDiscussion: Discussion) => void;
}

interface EditDiscussionFormData {
  title: string;
  content: string;
  type: "DISCUSSION" | "ANNOUNCEMENT" | "QUESTION" | "MEETING";
  tags: string[];
  meeting_link?: string;
  meeting_platform?: "GOOGLE_MEET" | "ZOOM" | "TEAMS" | "SKYPE";
  meeting_scheduled_at?: string;
  meeting_duration_minutes?: number;
}

export function EditDiscussion({
  discussion,
  isOpen,
  onClose,
  onDiscussionUpdated,
}: EditDiscussionProps) {
  const { t } = useTranslation();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formData, setFormData] = useState<EditDiscussionFormData>({
    title: "",
    content: "",
    type: "DISCUSSION",
    tags: [],
    meeting_link: "",
    meeting_platform: "GOOGLE_MEET",
    meeting_scheduled_at: "",
    meeting_duration_minutes: 60,
  });
  const [newTag, setNewTag] = useState("");
  const [scheduleMeeting, setScheduleMeeting] = useState(false);

  // Initialize form data when discussion changes
  useEffect(() => {
    if (discussion) {
      // Clean HTML content before setting it in the form
      const cleanContent = cleanHtmlContent(discussion.content || "");

      setFormData({
        title: discussion.title || "",
        content: cleanContent,
        type: discussion.type || "DISCUSSION",
        tags: discussion.tags || [],
        meeting_link: discussion.meeting_link || "",
        meeting_platform: discussion.meeting_platform || "GOOGLE_MEET",
        meeting_scheduled_at: discussion.meeting_scheduled_at || "",
        meeting_duration_minutes: discussion.meeting_duration_minutes || 60,
      });
      setScheduleMeeting(!!discussion.meeting_link);
    }
  }, [discussion]);

  // Function to clean HTML content
  const cleanHtmlContent = (content: string): string => {
    if (!content) return "";

    // Remove HTML tags
    let cleanContent = content.replace(/<[^>]*>/g, "");

    // Decode HTML entities
    cleanContent = cleanContent
      .replace(/&amp;/g, "&")
      .replace(/&lt;/g, "<")
      .replace(/&gt;/g, ">")
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'")
      .replace(/&nbsp;/g, " ");

    return cleanContent;
  };

  const handleInputChange = (
    field: keyof EditDiscussionFormData,
    value: any
  ) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handleAddTag = () => {
    if (newTag.trim() && !formData.tags.includes(newTag.trim())) {
      setFormData((prev) => ({
        ...prev,
        tags: [...prev.tags, newTag.trim()],
      }));
      setNewTag("");
    }
  };

  const handleRemoveTag = (tagToRemove: string) => {
    setFormData((prev) => ({
      ...prev,
      tags: prev.tags.filter((tag) => tag !== tagToRemove),
    }));
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      e.preventDefault();
      handleAddTag();
    }
  };

  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return "0 Bytes";
    const k = 1024;
    const sizes = ["Bytes", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
  };

  const handleSubmit = async () => {
    if (!discussion || !formData.title.trim() || !formData.content.trim()) {
      toast.error(t("community.please_fill_required_fields"));
      return;
    }

    try {
      setIsSubmitting(true);

      const updateData: UpdateDiscussionRequest = {
        title: formData.title.trim(),
        content: formData.content.trim(),
        type: formData.type,
        tags: formData.tags,
      };

      // Add meeting information if scheduled
      if (scheduleMeeting) {
        updateData.meeting_link = formData.meeting_link;
        updateData.meeting_platform = formData.meeting_platform;
        updateData.meeting_scheduled_at = formData.meeting_scheduled_at;
        updateData.meeting_duration_minutes = formData.meeting_duration_minutes;
      }

      const updatedDiscussion = await communityService.updateDiscussion(
        discussion._id,
        updateData
      );

      toast.success(t("community.discussion_updated_successfully"));
      onDiscussionUpdated(updatedDiscussion);
      onClose();
    } catch (error: any) {
      toast.error(t("community.failed_to_update_discussion"));
      console.error("Update discussion error:", error);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!discussion) return null;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{t("community.edit_discussion")}</DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          {/* Basic Information */}
          <div className="space-y-4">
            <h3 className="text-lg font-semibold">
              {t("community.basic_information")}
            </h3>

            <div className="space-y-2">
              <Label htmlFor="title">{t("community.title")} *</Label>
              <Input
                id="title"
                value={formData.title}
                onChange={(e) => handleInputChange("title", e.target.value)}
                placeholder={t("community.enter_discussion_title")}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="type">{t("community.type")}</Label>
              <Select
                value={formData.type}
                onValueChange={(value: any) => handleInputChange("type", value)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="DISCUSSION">
                    {t("community.discussion")}
                  </SelectItem>
                  <SelectItem value="ANNOUNCEMENT">
                    {t("community.announcement")}
                  </SelectItem>
                  <SelectItem value="QUESTION">
                    {t("community.question")}
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="content">{t("community.content")} *</Label>
              <Textarea
                id="content"
                value={formData.content}
                onChange={(e) => handleInputChange("content", e.target.value)}
                placeholder={t("community.write_discussion_content")}
                rows={6}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="tags">{t("community.tags")}</Label>
              <div className="flex gap-2">
                <Input
                  id="tags"
                  value={newTag}
                  onChange={(e) => setNewTag(e.target.value)}
                  onKeyPress={handleKeyPress}
                  placeholder={t("community.add_tag")}
                />
                <Button type="button" onClick={handleAddTag} variant="outline">
                  Add
                </Button>
              </div>
              {formData.tags.length > 0 && (
                <div className="flex flex-wrap gap-2 mt-2">
                  {formData.tags.map((tag, index) => (
                    <Badge
                      key={index}
                      variant="secondary"
                      className="flex items-center gap-1"
                    >
                      {tag}
                      <button
                        type="button"
                        onClick={() => handleRemoveTag(tag)}
                        className="ml-1 hover:text-destructive"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </Badge>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Meeting Information */}
          <div className="space-y-4">
            <div className="flex items-center space-x-2">
              <input
                type="checkbox"
                id="scheduleMeeting"
                checked={scheduleMeeting}
                onChange={(e) => setScheduleMeeting(e.target.checked)}
                className="rounded"
              />
              <Label htmlFor="scheduleMeeting">
                {t("community.schedule_meeting")}
              </Label>
            </div>

            {scheduleMeeting && (
              <div className="space-y-4 pl-6 border-l-2 border-gray-200">
                <div className="space-y-2">
                  <Label htmlFor="platform">{t("community.platform")}</Label>
                  <Select
                    value={formData.meeting_platform}
                    onValueChange={(value: any) =>
                      handleInputChange("meeting_platform", value)
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="GOOGLE_MEET">
                        {t("community.google_meet")}
                      </SelectItem>
                      <SelectItem value="ZOOM">
                        {t("community.zoom")}
                      </SelectItem>
                      <SelectItem value="TEAMS">
                        {t("community.microsoft_teams")}
                      </SelectItem>
                      <SelectItem value="SKYPE">
                        {t("community.skype")}
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="meeting_link">
                    {t("community.meeting_link")}
                  </Label>
                  <Input
                    id="meeting_link"
                    type="url"
                    value={formData.meeting_link}
                    onChange={(e) =>
                      handleInputChange("meeting_link", e.target.value)
                    }
                    placeholder={t("community.meeting_link_placeholder")}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="meeting_scheduled_at">
                    {t("community.date_time")}
                  </Label>
                  <Input
                    id="meeting_scheduled_at"
                    type="datetime-local"
                    value={formData.meeting_scheduled_at}
                    onChange={(e) =>
                      handleInputChange("meeting_scheduled_at", e.target.value)
                    }
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="meeting_duration_minutes">
                    {t("community.duration_minutes")}
                  </Label>
                  <Input
                    id="meeting_duration_minutes"
                    type="number"
                    min="15"
                    max="480"
                    value={formData.meeting_duration_minutes}
                    onChange={(e) =>
                      handleInputChange(
                        "meeting_duration_minutes",
                        parseInt(e.target.value)
                      )
                    }
                  />
                </div>
              </div>
            )}
          </div>

          {/* Action Buttons */}
          <div className="flex justify-end space-x-2 pt-4">
            <Button onClick={onClose} variant="outline">
              {t("community.cancel")}
            </Button>
            <Button
              onClick={handleSubmit}
              disabled={
                isSubmitting ||
                !formData.title.trim() ||
                !formData.content.trim()
              }
            >
              {isSubmitting ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                  {t("community.updating")}
                </>
              ) : (
                <>
                  <Send className="w-4 h-4 mr-2" />
                  {t("community.edit")}
                </>
              )}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
