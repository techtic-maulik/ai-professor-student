"use client";

import { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Send } from "lucide-react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import {
  communityService,
  Reply,
  UpdateReplyRequest,
} from "@/services/community.service";

interface EditReplyProps {
  reply: Reply | null;
  isOpen: boolean;
  onClose: () => void;
  onReplyUpdated: (updatedReply: Reply) => void;
}

interface EditReplyFormData {
  content: string;
  mentions: string[];
}

export function EditReply({
  reply,
  isOpen,
  onClose,
  onReplyUpdated,
}: EditReplyProps) {
  const { t } = useTranslation();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formData, setFormData] = useState<EditReplyFormData>({
    content: "",
    mentions: [],
  });

  // Initialize form data when reply changes
  useEffect(() => {
    if (reply) {
      // Clean HTML content before setting it in the form
      const cleanContent = cleanHtmlContent(reply.content || "");

      // Ensure mentions are properly formatted as strings
      const cleanMentions = cleanMentionsArray(reply.mentions || []);

      setFormData({
        content: cleanContent,
        mentions: cleanMentions,
      });
    }
  }, [reply]);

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

  // Function to clean and validate mentions array
  const cleanMentionsArray = (mentions: any[]): string[] => {
    if (!Array.isArray(mentions)) return [];

    return mentions
      .filter((mention) => mention != null && mention !== undefined)
      .map((mention) => {
        // Convert to string and clean
        const mentionStr = String(mention).trim();

        // Ensure it's a valid mention format (starts with @)
        if (mentionStr.startsWith("@")) {
          return mentionStr;
        } else if (mentionStr.includes("@")) {
          // Extract the @username part
          const match = mentionStr.match(/@\w+/);
          return match ? match[0] : mentionStr;
        } else {
          // If no @ found, add it
          return mentionStr.startsWith("@") ? mentionStr : `@${mentionStr}`;
        }
      })
      .filter((mention) => mention.length > 1); // Remove empty mentions
  };

  const handleInputChange = (field: keyof EditReplyFormData, value: any) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handleSubmit = async () => {
    if (!reply || !formData.content.trim()) {
      toast.error(t("community.please_fill_required_fields"));
      return;
    }

    try {
      setIsSubmitting(true);

      // Ensure mentions are properly formatted before sending
      const validatedMentions = cleanMentionsArray(formData.mentions);

      const updateData: UpdateReplyRequest = {
        content: formData.content.trim(),
        mentions: validatedMentions,
      };

      console.log("Sending update data:", updateData); // Debug log

      const updatedReply = await communityService.updateReply(
        reply._id,
        updateData
      );

      toast.success(t("community.reply_updated_successfully"));
      onReplyUpdated(updatedReply);
      onClose();
    } catch (error: any) {
      console.error("Update reply error:", error);
      if (error.message?.includes("mentions")) {
        toast.error("Invalid mentions format. Please check your mentions.");
      } else {
        toast.error(t("community.failed_to_update_reply"));
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!reply) return null;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>{t("community.edit_reply")}</DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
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

          {/* Action Buttons */}
          <div className="flex justify-end space-x-2 pt-4">
            <Button onClick={onClose} variant="outline">
              {t("community.cancel")}
            </Button>
            <Button
              onClick={handleSubmit}
              disabled={isSubmitting || !formData.content.trim()}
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
