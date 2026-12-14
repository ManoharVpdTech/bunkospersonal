import * as React from "react";
import { StationSettings, EditableStationSettings } from "@/types/settings";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Loader2, Fuel, Pipette, Container, ExternalLink } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import Link from "next/link";
import { ROUTES } from "@/lib/constants/routes";

interface StationSettingsProps {
  settings: StationSettings;
  onSave: (data: EditableStationSettings) => Promise<void>;
  saving: boolean;
  /** Controls Manager-specific enhancements vs Dealer view */
  roleMode?: "DEALER" | "MANAGER";
  /** Station configuration summary — read-only counts from FuelStation */
  stationConfig?: {
    dispenserCount: number;
    nozzleCount: number;
    tankCount: number;
    address?: string;
    city?: string;
    state?: string;
    postalCode?: string;
  };
}

export function StationSettingsSection({ settings, onSave, saving, roleMode = "DEALER", stationConfig }: StationSettingsProps) {
  const [formData, setFormData] = React.useState<EditableStationSettings>({
    operatingStatus: settings.operatingStatus,
    contactEmail: settings.contactEmail || "",
    contactPhone: settings.contactPhone || "",
    timezone: settings.timezone,
  });

  const [isDirty, setIsDirty] = React.useState(false);

  const handleChange = (field: keyof EditableStationSettings, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    setIsDirty(true);
  };

  const handleSave = async () => {
    await onSave(formData);
    setIsDirty(false);
  };

  const isManager = roleMode === "MANAGER";

  return (
    <div className="space-y-6">
      {/* Station Identity */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Station Identity</CardTitle>
              <CardDescription>
                {isManager
                  ? "Your assigned station details. Core identity is managed by the Dealer."
                  : "Core details about this station (Managed by Dealer)."
                }
              </CardDescription>
            </div>
            <Badge variant={settings.operatingStatus === "Active" ? "success" : "warning"}>
              {settings.operatingStatus}
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label>Station Name (Read Only)</Label>
              <Input value={settings.stationName} disabled className="bg-muted" />
            </div>
            <div className="space-y-2">
              <Label>Station Code (Read Only)</Label>
              <Input value={settings.stationCode} disabled className="bg-muted" />
            </div>
            <div className="space-y-2">
              <Label>Contact Email</Label>
              <Input 
                value={formData.contactEmail} 
                onChange={(e) => handleChange("contactEmail", e.target.value)} 
              />
            </div>
            <div className="space-y-2">
              <Label>Contact Phone</Label>
              <Input 
                value={formData.contactPhone} 
                onChange={(e) => handleChange("contactPhone", e.target.value)} 
              />
            </div>
          </div>

          {/* Address summary for managers — read-only from station config */}
          {isManager && stationConfig?.address && (
            <div className="pt-2 border-t">
              <p className="text-xs text-muted-foreground font-medium mb-2">Station Address (Read Only)</p>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label>Address</Label>
                  <Input value={stationConfig.address} disabled className="bg-muted" />
                </div>
                <div className="space-y-2">
                  <Label>City</Label>
                  <Input value={stationConfig.city || ""} disabled className="bg-muted" />
                </div>
                <div className="space-y-2">
                  <Label>State</Label>
                  <Input value={stationConfig.state || ""} disabled className="bg-muted" />
                </div>
                <div className="space-y-2">
                  <Label>Postal Code</Label>
                  <Input value={stationConfig.postalCode || ""} disabled className="bg-muted" />
                </div>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Operational Preferences */}
      <Card>
        <CardHeader>
          <CardTitle>Operational Preferences</CardTitle>
          <CardDescription>Configure operating context for this station.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label>Timezone</Label>
              <Select value={formData.timezone} onValueChange={(val) => handleChange("timezone", val)}>
                <SelectTrigger>
                  <SelectValue placeholder="Select Timezone" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Asia/Kolkata">IST (Asia/Kolkata)</SelectItem>
                  <SelectItem value="UTC">UTC</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Operating Status</Label>
              <Select value={formData.operatingStatus} onValueChange={(val: string) => handleChange("operatingStatus", val)}>
                <SelectTrigger>
                  <SelectValue placeholder="Select Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Active">Active</SelectItem>
                  <SelectItem value="Inactive">Inactive</SelectItem>
                  <SelectItem value="Maintenance">Maintenance</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Station Configuration Summary — Manager only, read-only */}
      {isManager && stationConfig && (
        <Card>
          <CardHeader>
            <CardTitle>Station Configuration</CardTitle>
            <CardDescription>
              Read-only overview. Manage station equipment from the respective modules.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <Link href={ROUTES.MANAGER.FUEL_DISPENSING} className="block group">
                <div className="flex items-center gap-4 p-4 rounded-lg border border-border bg-card hover:bg-accent/50 transition-colors">
                  <div className="p-3 rounded-full bg-primary/10 text-primary">
                    <Fuel className="h-5 w-5" />
                  </div>
                  <div className="flex-1">
                    <p className="text-sm text-muted-foreground">Dispensers</p>
                    <p className="text-2xl font-semibold text-foreground">{stationConfig.dispenserCount}</p>
                  </div>
                  <ExternalLink className="h-4 w-4 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
                </div>
              </Link>

              <Link href={ROUTES.MANAGER.FUEL_DISPENSING} className="block group">
                <div className="flex items-center gap-4 p-4 rounded-lg border border-border bg-card hover:bg-accent/50 transition-colors">
                  <div className="p-3 rounded-full bg-primary/10 text-primary">
                    <Pipette className="h-5 w-5" />
                  </div>
                  <div className="flex-1">
                    <p className="text-sm text-muted-foreground">Nozzles</p>
                    <p className="text-2xl font-semibold text-foreground">{stationConfig.nozzleCount}</p>
                  </div>
                  <ExternalLink className="h-4 w-4 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
                </div>
              </Link>

              <Link href={ROUTES.MANAGER.INVENTORY} className="block group">
                <div className="flex items-center gap-4 p-4 rounded-lg border border-border bg-card hover:bg-accent/50 transition-colors">
                  <div className="p-3 rounded-full bg-primary/10 text-primary">
                    <Container className="h-5 w-5" />
                  </div>
                  <div className="flex-1">
                    <p className="text-sm text-muted-foreground">Tanks</p>
                    <p className="text-2xl font-semibold text-foreground">{stationConfig.tankCount}</p>
                  </div>
                  <ExternalLink className="h-4 w-4 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
                </div>
              </Link>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Save / Cancel */}
      <div className="flex justify-end gap-3 sticky bottom-4 z-10 bg-background/80 backdrop-blur-sm p-4 rounded-lg border shadow-sm">
        <Button 
          variant="outline" 
          disabled={!isDirty || saving}
          onClick={() => {
            setFormData({
              operatingStatus: settings.operatingStatus,
              contactEmail: settings.contactEmail || "",
              contactPhone: settings.contactPhone || "",
              timezone: settings.timezone,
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
