import * as React from "react";
import { UserSettings, EditableUserSettings } from "@/types/settings";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Loader2 } from "lucide-react";

interface ProfileSettingsProps {
  settings: UserSettings;
  onSave: (data: EditableUserSettings) => Promise<void>;
  saving: boolean;
}

export function ProfileSettings({ settings, onSave, saving }: ProfileSettingsProps) {
  const [formData, setFormData] = React.useState<EditableUserSettings>({
    displayName: settings.displayName,
    phone: settings.phone || "",
    timezone: settings.timezone,
    language: settings.language,
    notificationPreferences: { ...settings.notificationPreferences }
  });

  const [isDirty, setIsDirty] = React.useState(false);

  const handleChange = (field: keyof EditableUserSettings, value: any) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    setIsDirty(true);
  };

  const handleNotifChange = (field: keyof typeof settings.notificationPreferences, checked: boolean) => {
    setFormData(prev => ({
      ...prev,
      notificationPreferences: { ...prev.notificationPreferences, [field]: checked }
    }));
    setIsDirty(true);
  };

  const handleSave = async () => {
    await onSave(formData);
    setIsDirty(false);
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Personal Information</CardTitle>
          <CardDescription>Manage your profile details and contact information.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label>Display Name</Label>
              <Input 
                value={formData.displayName} 
                onChange={(e) => handleChange("displayName", e.target.value)} 
              />
            </div>
            <div className="space-y-2">
              <Label>Role (Read Only)</Label>
              <Input value={settings.role} disabled className="bg-muted" />
            </div>
            <div className="space-y-2">
              <Label>Email (Read Only)</Label>
              <Input value={settings.email} disabled className="bg-muted" />
            </div>
            <div className="space-y-2">
              <Label>Phone</Label>
              <Input 
                value={formData.phone} 
                onChange={(e) => handleChange("phone", e.target.value)} 
                placeholder="+91"
              />
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Notification Preferences</CardTitle>
          <CardDescription>Choose which operational alerts you want to receive.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-4">
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label>Shift Verifications</Label>
                <p className="text-xs text-muted-foreground">Alerts for shift submissions</p>
              </div>
              <Switch 
                checked={formData.notificationPreferences.shiftVerification} 
                onCheckedChange={(c) => handleNotifChange("shiftVerification", c)} 
              />
            </div>
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label>Low Stock Alerts</Label>
                <p className="text-xs text-muted-foreground">When tank levels drop</p>
              </div>
              <Switch 
                checked={formData.notificationPreferences.lowStock} 
                onCheckedChange={(c) => handleNotifChange("lowStock", c)} 
              />
            </div>
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label>Delivery Discrepancies</Label>
                <p className="text-xs text-muted-foreground">Variance in decantation</p>
              </div>
              <Switch 
                checked={formData.notificationPreferences.deliveryDiscrepancies} 
                onCheckedChange={(c) => handleNotifChange("deliveryDiscrepancies", c)} 
              />
            </div>
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label>Compliance Expiry</Label>
                <p className="text-xs text-muted-foreground">Documents expiring soon</p>
              </div>
              <Switch 
                checked={formData.notificationPreferences.complianceExpiry} 
                onCheckedChange={(c) => handleNotifChange("complianceExpiry", c)} 
              />
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="flex justify-end gap-3 sticky bottom-4 z-10 bg-background/80 backdrop-blur-sm p-4 rounded-lg border shadow-sm">
        <Button 
          variant="outline" 
          disabled={!isDirty || saving}
          onClick={() => {
            setFormData({
              displayName: settings.displayName,
              phone: settings.phone || "",
              timezone: settings.timezone,
              language: settings.language,
              notificationPreferences: { ...settings.notificationPreferences }
            });
            setIsDirty(false);
          }}
        >
          Cancel
        </Button>
        <Button onClick={handleSave} disabled={!isDirty || saving}>
          {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          Save Changes
        </Button>
      </div>
    </div>
  );
}
