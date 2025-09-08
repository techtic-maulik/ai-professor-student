"use client";

import { useState, useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Skeleton } from "@/components/ui/skeleton";
import {
  User,
  Shield,
  Lock,
  Save,
  AlertCircle,
  CheckCircle,
  Eye,
  EyeOff,
  Upload,
  Camera,
} from "lucide-react";
import { authService } from "@/services/auth.service";
import { getAvatarUrl } from "@/lib/avatar-utils";
import { triggerProfileUpdated } from "@/lib/event-utils";
import { toast } from "sonner";

interface UserProfile {
  _id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  address?: string;
  dateOfBirth?: string;
  profile_pic?: string;
  school_id: string;
  student_code: string;
  role: {
    id: string;
    name: string;
  };
  created_at: string;
  updated_at: string;
  last_logged_in: string;
}

export default function AccountPage() {
  const { t } = useTranslation();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    firstName: "",
    lastName: "",
    email: "",
  });

  const [notifications, setNotifications] = useState({
    emailNotifications: true,
    pushNotifications: true,
    weeklyDigest: false,
    courseUpdates: true,
    discussionReplies: true,
  });

  const [privacy, setPrivacy] = useState({
    profileVisibility: true,
    showEmail: false,
    showPhone: false,
    allowMessages: true,
  });

  const [validationErrors, setValidationErrors] = useState<{
    [key: string]: string;
  }>({});

  // Image upload state
  const [imageUploading, setImageUploading] = useState(false);
  const [profileImage, setProfileImage] = useState<string | null>(null);
  const [previewImage, setPreviewImage] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const validatePersonalInfo = (): boolean => {
    const errors: { [key: string]: string } = {};

    // Required field validation
    if (!formData.firstName.trim()) {
      errors.firstName = t("account.validation.first_name_required");
    }

    if (!formData.lastName.trim()) {
      errors.lastName = t("account.validation.last_name_required");
    }

    setValidationErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleInputChange = (field: string, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    // Clear validation error for this field when user starts typing
    if (validationErrors[field]) {
      setValidationErrors((prev) => ({ ...prev, [field]: "" }));
    }
    setError(null);
    setSuccess(null);
  };

  const [passwordForm, setPasswordForm] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });
  const [passwordErrors, setPasswordErrors] = useState<{
    [key: string]: string;
  }>({});
  const [passwordLoading, setPasswordLoading] = useState(false);
  const [passwordVisibility, setPasswordVisibility] = useState({
    currentPassword: false,
    newPassword: false,
    confirmPassword: false,
  });

  const togglePasswordVisibility = (field: string) => {
    setPasswordVisibility((prev) => ({
      ...prev,
      [field]: !prev[field as keyof typeof prev],
    }));
  };

  const validatePassword = (): boolean => {
    const errors: { [key: string]: string } = {};

    if (!passwordForm.currentPassword) {
      errors.currentPassword = t(
        "account.validation.current_password_required"
      );
    }

    if (!passwordForm.newPassword) {
      errors.newPassword = t("account.validation.new_password_required");
    } else if (passwordForm.newPassword.length < 8) {
      errors.newPassword = t("account.validation.password_min_length");
    } else if (
      !/(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/.test(passwordForm.newPassword)
    ) {
      errors.newPassword = t("account.validation.password_complexity");
    }

    if (!passwordForm.confirmPassword) {
      errors.confirmPassword = t(
        "account.validation.confirm_password_required"
      );
    } else if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      errors.confirmPassword = t("account.validation.passwords_dont_match");
    }

    if (
      passwordForm.currentPassword &&
      passwordForm.newPassword &&
      passwordForm.currentPassword === passwordForm.newPassword
    ) {
      errors.newPassword = t("account.validation.new_password_different");
    }

    setPasswordErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handlePasswordChange = (field: string, value: string) => {
    setPasswordForm((prev) => ({ ...prev, [field]: value }));
    if (passwordErrors[field]) {
      setPasswordErrors((prev) => ({ ...prev, [field]: "" }));
    }
    setError(null);
    setSuccess(null);
  };

  const handlePasswordSubmit = async () => {
    if (!validatePassword()) {
      setError(t("account.validation.fix_validation_errors"));
      return;
    }

    try {
      setPasswordLoading(true);
      setError(null);
      setSuccess(null);

      // Call the auth service to change password using setNewPassword
      const response = await authService.setNewPassword(
        passwordForm.currentPassword,
        passwordForm.newPassword
      );

      if (response.success) {
        setSuccess(t("account.password_changed"));
        setPasswordForm({
          currentPassword: "",
          newPassword: "",
          confirmPassword: "",
        });
        setPasswordErrors({});
        setPasswordVisibility({
          currentPassword: false,
          newPassword: false,
          confirmPassword: false,
        });
      } else {
        setError(response.message || t("account.failed_change_password"));
      }
    } catch (error: any) {
      console.error("Password change error:", error);
      setError(error.message || t("account.check_current_password"));
    } finally {
      setPasswordLoading(false);
    }
  };

  const handleNotificationChange = (key: string, value: boolean) => {
    setNotifications((prev) => ({ ...prev, [key]: value }));
  };

  const handlePrivacyChange = (key: string, value: boolean) => {
    setPrivacy((prev) => ({ ...prev, [key]: value }));
  };

  // Image upload functions
  const handleImageUpload = async (file: File) => {
    if (!file) return;

    // Validate file type
    if (!file.type.startsWith("image/")) {
      toast.error(t("account.image_upload.invalid_file_type"));
      return;
    }

    try {
      setImageUploading(true);

      // Upload profile image using the new direct upload method
      const imagePath = await authService.uploadProfileImageDirect(file);

      // Create a preview URL for the uploaded image
      const imageUrl = process.env.NEXT_PUBLIC_NODE_ENV === "production"? imagePath : `${
        process.env.NEXT_PUBLIC_API_BASE_URL ||
        "https://api.ai-professor.websitetestingbox.com"
      }/${imagePath}`;
      setProfileImage(imageUrl);

      // Clear preview image and cleanup URL after successful upload
      if (previewImage) {
        URL.revokeObjectURL(previewImage);
        setPreviewImage(null);
      }

      toast.success(t("account.image_upload.success"));

      // Update profile with new image path
      if (profile) {
        setProfile({
          ...profile,
          profile_pic: imagePath,
        });

        // Also update the profile in the backend with the new image path
        try {
          const profileData = {
            first_name: profile.firstName,
            last_name: profile.lastName,
            phone: profile.phone,
            address: profile.address,
            date_of_birth: profile.dateOfBirth,
            profile_pic: imagePath,
          };

          await authService.updateStudentProfile(
            profile._id,
            profile.school_id,
            profileData
          );

          // Update localStorage with new profile image
          try {
            const storedUser = localStorage.getItem("user");
            if (storedUser) {
              const userData = JSON.parse(storedUser);
              const updatedUserData = {
                ...userData,
                profile_pic: imagePath,
              };
              localStorage.setItem("user", JSON.stringify(updatedUserData));

              // Trigger event to notify other components about profile update
              triggerProfileUpdated();
            }
          } catch (error) {
            console.error("Failed to update localStorage with image:", error);
          }
        } catch (error) {
          console.error("Failed to update profile with image path:", error);
          // Don't show error to user as the image upload was successful
        }
      }
    } catch (error) {
      console.error("Image upload error:", error);
      toast.error(t("account.image_upload.failed"));

      // Clear preview on upload failure and cleanup URL
      if (previewImage) {
        URL.revokeObjectURL(previewImage);
        setPreviewImage(null);
      }
    } finally {
      setImageUploading(false);
    }
  };

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      // Clean up previous preview URL if it exists
      if (previewImage) {
        URL.revokeObjectURL(previewImage);
      }

      // Create immediate preview
      const previewUrl = URL.createObjectURL(file);
      setPreviewImage(previewUrl);

      // Proceed with upload
      handleImageUpload(file);
    }
    // Reset input value to allow selecting the same file again
    if (event.target) {
      event.target.value = "";
    }
  };

  const triggerFileInput = () => {
    fileInputRef.current?.click();
  };

  useEffect(() => {
    fetchProfile();
  }, []);

  // Separate useEffect for preview image cleanup
  useEffect(() => {
    return () => {
      if (previewImage) {
        URL.revokeObjectURL(previewImage);
      }
    };
  }, [previewImage]);

  const fetchProfile = async () => {
    try {
      setLoading(true);
      setError(null);

      const response = await authService.getProfile();
      console.log("Profile API response:", response);

      // Handle the API response structure - data is returned directly
      const userData = response;

      const profileData: UserProfile = {
        _id: userData._id || userData.id || "",
        firstName: userData.first_name || "",
        lastName: userData.last_name || "",
        email: userData.email || "",
        phone: userData.phone || "",
        address: userData.address || "",
        dateOfBirth: userData.date_of_birth || "",
        profile_pic: userData.profile_pic || "",
        school_id: userData.school_id || "",
        student_code: userData.student_code || "",
        role: userData.role || { id: "", name: "" },
        created_at: userData.created_at || "",
        updated_at: userData.updated_at || "",
        last_logged_in: userData.last_logged_in || "",
      };

      console.log("Processed profile data:", profileData);

      setProfile(profileData);
      setFormData({
        firstName: profileData.firstName,
        lastName: profileData.lastName,
        email: profileData.email,
      });

      // Set profile image URL if profile_pic exists
      if (userData.profile_pic) {
        const imageUrl = process.env.NEXT_PUBLIC_NODE_ENV === "production"? userData.profile_pic : `${
          process.env.NEXT_PUBLIC_API_BASE_URL ||
          "https://api.ai-professor.websitetestingbox.com"
        }/${userData.profile_pic}`;
        setProfileImage(imageUrl);
      }

      console.log("Form data set to:", {
        firstName: profileData.firstName,
        lastName: profileData.lastName,
        email: profileData.email,
      });
    } catch (error) {
      console.error("Failed to fetch profile:", error);
      setError(t("account.failed_update_profile"));
    } finally {
      setLoading(false);
    }
  };

  const handleSaveProfile = async () => {
    if (!validatePersonalInfo()) {
      setError(t("account.validation.fix_validation_errors"));
      return;
    }

    if (!profile) {
      setError(t("account.no_profile_data"));
      return;
    }

    try {
      setSaving(true);
      setError(null);
      setSuccess(null);

      // Prepare profile data for API
      const profileData = {
        first_name: formData.firstName,
        last_name: formData.lastName,
        phone: profile.phone,
        address: profile.address,
        date_of_birth: profile.dateOfBirth,
        profile_pic: profile.profile_pic,
      };

      // Call the API to update student profile
      const response = await authService.updateStudentProfile(
        profile._id,
        profile.school_id,
        profileData
      );

      if (response.success) {
        setSuccess(t("account.profile_updated"));

        // Update local profile state
        const updatedProfile = {
          ...profile,
          firstName: formData.firstName,
          lastName: formData.lastName,
          email: formData.email,
        };
        setProfile(updatedProfile);

        // Update localStorage with new user data
        try {
          const storedUser = localStorage.getItem("user");
          if (storedUser) {
            const userData = JSON.parse(storedUser);
            const updatedUserData = {
              ...userData,
              first_name: formData.firstName,
              last_name: formData.lastName,
              name: `${formData.firstName} ${formData.lastName}`,
              profile_pic: profile.profile_pic,
            };
            localStorage.setItem("user", JSON.stringify(updatedUserData));
            console.log(
              "Updated localStorage with new profile data:",
              updatedUserData
            );

            // Trigger event to notify other components about profile update
            triggerProfileUpdated();
          }
        } catch (error) {
          console.error("Failed to update localStorage:", error);
        }
      } else {
        setError(response.message || t("account.failed_update_profile"));
      }
    } catch (error: any) {
      console.error("Profile update error:", error);
      setError(error.message || t("account.failed_update_profile"));
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex-1 space-y-6 p-4 md:p-6 lg:p-8">
        <div className="flex flex-col space-y-2">
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-4 w-96" />
        </div>

        <div className="space-y-6">
          <div className="flex space-x-1">
            <Skeleton className="h-10 w-32" />
            <Skeleton className="h-10 w-32" />
          </div>

          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <Skeleton className="h-5 w-5" />
                <Skeleton className="h-6 w-48" />
              </div>
              <Skeleton className="h-4 w-80" />
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="flex items-center space-x-4">
                <Skeleton className="h-20 w-20 rounded-full" />
                <div className="space-y-2">
                  <Skeleton className="h-6 w-32" />
                  <Skeleton className="h-4 w-48" />
                  <Skeleton className="h-5 w-20" />
                </div>
              </div>

              <Separator />

              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <Skeleton className="h-4 w-24" />
                  <Skeleton className="h-10 w-full" />
                </div>
                <div className="space-y-2">
                  <Skeleton className="h-4 w-24" />
                  <Skeleton className="h-10 w-full" />
                </div>
                <div className="space-y-2">
                  <Skeleton className="h-4 w-16" />
                  <Skeleton className="h-10 w-full" />
                </div>
              </div>

              <Skeleton className="h-10 w-32" />
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  if (error && !profile) {
    return (
      <div className="flex-1 space-y-6 p-4 md:p-6 lg:p-8">
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
        <Button onClick={fetchProfile} variant="outline">
          {t("account.try_again")}
        </Button>
      </div>
    );
  }

  console.log('previewImage ||',profileImage)

  return (
    <div className="flex-1 space-y-6 p-4 md:p-6 lg:p-8">
      <div className="flex flex-col space-y-2">
        <h1 className="text-3xl font-bold tracking-tight">
          {t("account.my_account")}
        </h1>
        <p className="text-muted-foreground">
          {t("account.manage_account_settings")}
        </p>
      </div>

      {error && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {success && (
        <Alert>
          <CheckCircle className="h-4 w-4" />
          <AlertDescription>{success}</AlertDescription>
        </Alert>
      )}

      <Tabs defaultValue="personal" className="space-y-6">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="personal">
            {t("account.personal_info")}
          </TabsTrigger>
          <TabsTrigger value="security">
            {t("account.change_password")}
          </TabsTrigger>
        </TabsList>

        <TabsContent value="personal" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <User className="h-5 w-5" />
                {t("account.personal_information")}
              </CardTitle>
              <CardDescription>
                {t("account.update_personal_details")}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="flex items-center space-x-4">
                <div className="relative">
                  <Avatar className="h-20 w-20">
                    <AvatarImage
                      src={
                        previewImage ||
                        profileImage ||
                        getAvatarUrl(profile?.firstName, profile?.lastName) ||
                        "/placeholder.svg"
                      }
                    />
                    <AvatarFallback className="text-lg">
                      {profile?.firstName?.[0]}
                      {profile?.lastName?.[0]}
                    </AvatarFallback>
                  </Avatar>
                  <Button
                    size="sm"
                    variant="secondary"
                    className="absolute -bottom-1 -right-1 h-8 w-8 rounded-full p-0"
                    onClick={triggerFileInput}
                    disabled={imageUploading}
                  >
                    {imageUploading ? (
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-current" />
                    ) : (
                      <Camera className="h-4 w-4" />
                    )}
                  </Button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleFileSelect}
                    className="hidden"
                  />
                </div>
                <div className="space-y-1">
                  <h3 className="text-lg font-medium">
                    {profile?.firstName} {profile?.lastName}
                  </h3>
                  <p className="text-sm text-muted-foreground">
                    {profile?.student_code}
                  </p>
                  <Badge variant="secondary">{profile?.role?.name}</Badge>
                </div>
              </div>

              <Separator />

              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="firstName">{t("account.first_name")} *</Label>
                  <Input
                    id="firstName"
                    value={formData.firstName}
                    onChange={(e) =>
                      handleInputChange("firstName", e.target.value)
                    }
                    className={
                      validationErrors.firstName ? "border-red-500" : ""
                    }
                  />
                  {validationErrors.firstName && (
                    <p className="text-sm text-red-500">
                      {validationErrors.firstName}
                    </p>
                  )}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="lastName">{t("account.last_name")} *</Label>
                  <Input
                    id="lastName"
                    value={formData.lastName}
                    onChange={(e) =>
                      handleInputChange("lastName", e.target.value)
                    }
                    className={
                      validationErrors.lastName ? "border-red-500" : ""
                    }
                  />
                  {validationErrors.lastName && (
                    <p className="text-sm text-red-500">
                      {validationErrors.lastName}
                    </p>
                  )}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="email">{t("account.email")}</Label>
                  <Input
                    id="email"
                    type="email"
                    value={formData.email}
                    disabled
                    className="bg-gray-50 cursor-not-allowed"
                  />
                  <p className="text-sm text-gray-500">
                    {t("account.email_cannot_be_changed")}
                  </p>
                </div>
              </div>

              <Button onClick={handleSaveProfile} disabled={saving}>
                <Save className="h-4 w-4 mr-2" />
                {saving ? t("account.saving") : t("account.save_changes")}
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="security" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Shield className="h-5 w-5" />
                {t("account.change_password")}
              </CardTitle>
              <CardDescription>
                {t("account.security_settings")}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="currentPassword">
                  {t("account.current_password")} *
                </Label>
                <div className="relative">
                  <Input
                    id="currentPassword"
                    type={
                      passwordVisibility.currentPassword ? "text" : "password"
                    }
                    value={passwordForm.currentPassword}
                    onChange={(e) =>
                      handlePasswordChange("currentPassword", e.target.value)
                    }
                    className={
                      passwordErrors.currentPassword
                        ? "border-red-500 pr-10"
                        : "pr-10"
                    }
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                    onClick={() => togglePasswordVisibility("currentPassword")}
                  >
                    {passwordVisibility.currentPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </Button>
                </div>
                {passwordErrors.currentPassword && (
                  <p className="text-sm text-red-500">
                    {passwordErrors.currentPassword}
                  </p>
                )}
              </div>
              <div className="space-y-2">
                <Label htmlFor="newPassword">
                  {t("account.new_password")} *
                </Label>
                <div className="relative">
                  <Input
                    id="newPassword"
                    type={passwordVisibility.newPassword ? "text" : "password"}
                    value={passwordForm.newPassword}
                    onChange={(e) =>
                      handlePasswordChange("newPassword", e.target.value)
                    }
                    className={
                      passwordErrors.newPassword
                        ? "border-red-500 pr-10"
                        : "pr-10"
                    }
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                    onClick={() => togglePasswordVisibility("newPassword")}
                  >
                    {passwordVisibility.newPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </Button>
                </div>
                {passwordErrors.newPassword && (
                  <p className="text-sm text-red-500">
                    {passwordErrors.newPassword}
                  </p>
                )}
                <p className="text-sm text-gray-500">
                  {t("account.password_requirements")}
                </p>
              </div>
              <div className="space-y-2">
                <Label htmlFor="confirmPassword">
                  {t("account.confirm_new_password")} *
                </Label>
                <div className="relative">
                  <Input
                    id="confirmPassword"
                    type={
                      passwordVisibility.confirmPassword ? "text" : "password"
                    }
                    value={passwordForm.confirmPassword}
                    onChange={(e) =>
                      handlePasswordChange("confirmPassword", e.target.value)
                    }
                    className={
                      passwordErrors.confirmPassword
                        ? "border-red-500 pr-10"
                        : "pr-10"
                    }
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                    onClick={() => togglePasswordVisibility("confirmPassword")}
                  >
                    {passwordVisibility.confirmPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </Button>
                </div>
                {passwordErrors.confirmPassword && (
                  <p className="text-sm text-red-500">
                    {passwordErrors.confirmPassword}
                  </p>
                )}
              </div>
              <Button onClick={handlePasswordSubmit} disabled={passwordLoading}>
                <Lock className="h-4 w-4 mr-2" />
                {passwordLoading
                  ? t("account.updating_password")
                  : t("account.update_password")}
              </Button>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
