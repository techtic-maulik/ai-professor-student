"use client"

import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Textarea } from "@/components/ui/textarea"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Checkbox } from "@/components/ui/checkbox"
import { useTranslation } from "react-i18next"
import {
  Plus,
  X,
  Upload,
  Calendar,
  Clock,
  Video,
  Tag,
  Send,
  FileText,
  AtSign
} from "lucide-react"
import {
  communityService,
  CreateDiscussionRequest,
  Attachment
} from "@/services/community.service"
import { toast } from "sonner"
import { MentionInput } from "./MentionInput"

interface CreateDiscussionProps {
  schoolId: string
  onSuccess: () => void
  onCancel: () => void
}

interface FormData {
  title: string
  content: string
  type: 'DISCUSSION' | 'ANNOUNCEMENT' | 'QUESTION'
  tags: string[]
  mentions: string[]
  meeting_link: string
  meeting_platform: 'GOOGLE_MEET' | 'ZOOM' | 'TEAMS' | 'SKYPE'
  meeting_scheduled_at: string
  meeting_duration_minutes: number
  has_meeting: boolean
  attachments: File[]
}

export function CreateDiscussion({ schoolId, onSuccess, onCancel }: CreateDiscussionProps) {
  const { t } = useTranslation()
  const [isOpen, setIsOpen] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [tagInput, setTagInput] = useState("")

  const [formData, setFormData] = useState<FormData>({
    title: "",
    content: "",
    type: 'DISCUSSION',
    tags: [],
    mentions: [],
    meeting_link: "",
    meeting_platform: 'GOOGLE_MEET',
    meeting_scheduled_at: "",
    meeting_duration_minutes: 60,
    has_meeting: false,
    attachments: []
  })

  const handleSubmit = async () => {
    if (!formData.title.trim() || !formData.content.trim()) {
      toast.error(t('community.please_fill_required_fields'))
      return
    }

    try {
      setIsSubmitting(true)

      // Upload attachments first if any
      let attachments: Array<{
        original_filename: string
        stored_filename: string
        file_url: string
        mime_type: string
        file_size: number
      }> = []
      if (formData.attachments.length > 0) {
        for (const file of formData.attachments) {
          try {
            const filePath = await communityService.uploadForumAttachment(file)
            if (filePath) {
              attachments.push({
                original_filename: file.name,
                stored_filename: filePath.split('/').pop() || file.name,
                file_url: filePath,
                mime_type: file.type,
                file_size: file.size
              })
            }
          } catch (error) {
            toast.error(`Failed to upload ${file.name}`)
          }
        }
      }

      const discussionData: CreateDiscussionRequest = {
        school_id: schoolId,
        title: formData.title.trim(),
        content: formData.content.trim(),
        type: formData.type,
        tags: formData.tags,
        mentions: formData.mentions,
        attachments: attachments,
        meeting_link: formData.type === 'MEETING' ? formData.meeting_link : undefined,
        meeting_platform: formData.type === 'MEETING' ? formData.meeting_platform : undefined,
        meeting_scheduled_at: formData.type === 'MEETING' ? formData.meeting_scheduled_at : undefined,
        meeting_duration_minutes: formData.type === 'MEETING' ? formData.meeting_duration_minutes : undefined
      }

      const newDiscussion = await communityService.createDiscussion(discussionData)

      toast.success(t('community.discussion_created_successfully'))
      resetForm()
      setIsOpen(false)
      onSuccess()
    } catch (error: any) {
      toast.error(error.message || t('community.failed_to_create_discussion'))
    } finally {
      setIsSubmitting(false)
    }
  }

  const resetForm = () => {
    setFormData({
      title: "",
      content: "",
      type: 'DISCUSSION',
      tags: [],
      mentions: [],
      meeting_link: "",
      meeting_platform: 'GOOGLE_MEET',
      meeting_scheduled_at: "",
      meeting_duration_minutes: 60,
      has_meeting: false,
      attachments: []
    })
    setTagInput("")
  }

  const handleAddTag = () => {
    if (tagInput.trim() && !formData.tags.includes(tagInput.trim())) {
      setFormData(prev => ({
        ...prev,
        tags: [...prev.tags, tagInput.trim()]
      }))
      setTagInput("")
    }
  }

  const handleRemoveTag = (tagToRemove: string) => {
    setFormData(prev => ({
      ...prev,
      tags: prev.tags.filter(tag => tag !== tagToRemove)
    }))
  }

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files || [])
    setFormData(prev => ({
      ...prev,
      attachments: [...prev.attachments, ...files]
    }))
  }

  const handleRemoveFile = (index: number) => {
    setFormData(prev => ({
      ...prev,
      attachments: prev.attachments.filter((_, i) => i !== index)
    }))
  }

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return `0 ${t('community.bytes')}`
    const k = 1024
    const sizes = [t('community.bytes'), t('community.kb'), t('community.mb'), t('community.gb')]
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
  }

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button onClick={() => setIsOpen(true)}>
          <Plus className="w-4 h-4 mr-2" />
          {t('community.new_discussion')}
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{t('community.create_new_discussion')}</DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          {/* Basic Information */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">{t('community.basic_information')}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="title">{t('community.title')} *</Label>
                <Input
                  id="title"
                  placeholder={t('community.enter_discussion_title')}
                  value={formData.title}
                  onChange={(e) => setFormData(prev => ({ ...prev, title: e.target.value }))}
                  className="mt-1"
                />
              </div>

                             <div>
                 <Label htmlFor="type">{t('community.type')} *</Label>
                 <Select
                   value={formData.type}
                   onValueChange={(value: 'DISCUSSION' | 'ANNOUNCEMENT' | 'QUESTION' | 'MEETING') =>
                     setFormData(prev => ({
                       ...prev,
                       type: value
                     }))
                   }
                 >
                   <SelectTrigger className="mt-1">
                     <SelectValue />
                   </SelectTrigger>
                   <SelectContent>
                     <SelectItem value="DISCUSSION">{t('community.discussion')}</SelectItem>
                     <SelectItem value="QUESTION">{t('community.question')}</SelectItem>
                   </SelectContent>
                 </Select>
               </div>

              <div>
                <Label htmlFor="content">{t('community.content')} *</Label>
                <div className="mt-1">
                  <MentionInput
                    value={formData.content}
                    onChange={(content, mentions) => setFormData(prev => ({
                      ...prev,
                      content,
                      mentions
                    }))}
                    placeholder={t('community.write_discussion_content')}
                    rows={6}
                    className="mt-1"
                  />
                </div>
                <p className="text-sm text-gray-500 mt-1">
                  {t('community.mention_tip') || 'Type @ to mention users'}
                </p>
              </div>
            </CardContent>
          </Card>

          {/* Tags */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">{t('community.tags')}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex space-x-2">
                <Input
                  placeholder={t('community.add_tag')}
                  value={tagInput}
                  onChange={(e) => setTagInput(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), handleAddTag())}
                />
                <Button onClick={handleAddTag} disabled={!tagInput.trim()}>
                  <Plus className="w-4 h-4" />
                </Button>
              </div>

              {formData.tags.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {formData.tags.map((tag) => (
                    <Badge key={tag} variant="outline" className="flex items-center space-x-1">
                      <Tag className="w-3 h-3" />
                      <span>{tag}</span>
                      <button
                        onClick={() => handleRemoveTag(tag)}
                        className="ml-1 hover:text-red-600"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </Badge>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Meeting Information */}
          {formData.type === 'MEETING' && (
          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center space-x-2">
                <Video className="w-5 h-5" />
                <span>{t('community.meeting_information')}</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
                                            {formData.type === 'MEETING' && (
                 <div className="flex items-center space-x-2">
                   <Checkbox
                     id="has_meeting"
                     checked={true}
                     disabled={true}
                     onCheckedChange={() => {}}
                   />
                   <Label htmlFor="has_meeting">
                     {t('community.meeting_required') || 'Meeting Required'}
                   </Label>
                 </div>
               )}

                             {formData.type === 'MEETING' && (
                <div className="space-y-4 pl-6">
                  <div>
                    <Label htmlFor="meeting_platform">{t('community.platform')}</Label>
                    <Select
                      value={formData.meeting_platform}
                      onValueChange={(value: 'GOOGLE_MEET' | 'ZOOM' | 'TEAMS' | 'SKYPE') =>
                        setFormData(prev => ({ ...prev, meeting_platform: value }))
                      }
                    >
                      <SelectTrigger className="mt-1">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="GOOGLE_MEET">{t('community.google_meet')}</SelectItem>
                        <SelectItem value="ZOOM">{t('community.zoom')}</SelectItem>
                        <SelectItem value="TEAMS">{t('community.microsoft_teams')}</SelectItem>
                        <SelectItem value="SKYPE">{t('community.skype')}</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <Label htmlFor="meeting_link">{t('community.meeting_link')}</Label>
                    <Input
                      id="meeting_link"
                      placeholder={t('community.meeting_link_placeholder')}
                      value={formData.meeting_link}
                      onChange={(e) => setFormData(prev => ({ ...prev, meeting_link: e.target.value }))}
                      className="mt-1"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="meeting_scheduled_at">{t('community.date_time')}</Label>
                      <Input
                        id="meeting_scheduled_at"
                        type="datetime-local"
                        value={formData.meeting_scheduled_at}
                        onChange={(e) => setFormData(prev => ({ ...prev, meeting_scheduled_at: e.target.value }))}
                        className="mt-1"
                      />
                    </div>

                    <div>
                      <Label htmlFor="meeting_duration_minutes">{t('community.duration_minutes')}</Label>
                      <Input
                        id="meeting_duration_minutes"
                        type="number"
                        min="15"
                        max="480"
                        value={formData.meeting_duration_minutes}
                        onChange={(e) => setFormData(prev => ({ ...prev, meeting_duration_minutes: parseInt(e.target.value) }))}
                        className="mt-1"
                      />
                    </div>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
          )}

          {/* Attachments */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center space-x-2">
                <FileText className="w-5 h-5" />
                <span>{t('community.attachments')}</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="attachments">{t('community.upload_files')}</Label>
                <Input
                  id="attachments"
                  type="file"
                  multiple
                  onChange={handleFileUpload}
                  className="mt-1"
                />
                <p className="text-sm text-gray-500 mt-1">
                  {t('community.supported_formats')}
                </p>
              </div>

              {formData.attachments.length > 0 && (
                <div className="space-y-2">
                  <h4 className="font-medium">{t('community.selected_files')}</h4>
                  {formData.attachments.map((file, index) => (
                    <div key={index} className="flex items-center justify-between p-2 border rounded">
                      <div className="flex items-center space-x-2">
                        <FileText className="w-4 h-4 text-gray-500" />
                        <span className="text-sm">{file.name}</span>
                        <span className="text-xs text-gray-500">
                          ({formatFileSize(file.size)})
                        </span>
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleRemoveFile(index)}
                      >
                        <X className="w-4 h-4" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Action Buttons */}
          <div className="flex justify-end space-x-2">
            <Button
              variant="outline"
              onClick={() => {
                setIsOpen(false)
                resetForm()
                onCancel()
              }}
            >
              {t('community.cancel')}
            </Button>
            <Button
              onClick={handleSubmit}
              disabled={isSubmitting || !formData.title.trim() || !formData.content.trim()}
            >
              {isSubmitting ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                  {t('community.creating')}
                </>
              ) : (
                <>
                  <Send className="w-4 h-4 mr-2" />
                  {t('community.create_discussion')}
                </>
              )}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
