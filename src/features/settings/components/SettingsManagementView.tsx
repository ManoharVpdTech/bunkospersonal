import { SectionSkeleton } from "@/components/ui/loading-patterns";
import * as React from "react";
import { useSettings } from "../hooks/useSettings";
import { ProfileSettings } from "./ProfileSettings";
import { OrganizationSettingsSection } from "./OrganizationSettings";
import { StationSettingsSection } from "./StationSettings";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { AlertCircle, CheckCircle2 } from "lucide-react";
import { useShell } from "@/components/layout/ShellContext";
import { useAuth } from "@/lib/auth/AuthContext";

interface SettingsManagementViewProps {
  roleMode: "DEALER" | "MANAGER" | "ATTENDANT";
}

export function SettingsManagementView({ roleMode }: SettingsManagementViewProps) {
  const { currentStation, isStationLoading } = useShell();
  const { user } = useAuth();
  
  // Managers and attendants work in context of their current/assigned station
  const targetStationId = (roleMode === "MANAGER" || roleMode === "ATTENDANT") 
    ? (currentStation?.id || user?.stationId) 
    : undefined;

  const {
    userSettings,
    orgSettings,
    stationSettings,
    loading,
    saving,
    error,
    success,
    saveUserSettings,
    saveOrgSettings,
    saveStationSettings,
    clearSuccess,
    clearError
  } = useSettings(targetStationId);

  // Auto-clear success/error messages
  React.useEffect(() => {
    if (success || error) {
      const timer = setTimeout(() => {
        clearSuccess();
        clearError();
      }, 5000);
      return () => clearTimeout(timer);
    }
  }, [success, error, clearSuccess, clearError]);

  if (loading) {
    return (
      <SectionSkeleton form rows={6} />
    );
  }

  return (
    <div className="space-y-6">
      {error && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>Error</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {success && (
        <Alert className="bg-emerald-50 text-emerald-900 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-900">
          <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
          <AlertTitle>Success</AlertTitle>
          <AlertDescription>{success}</AlertDescription>
        </Alert>
      )}

      {roleMode === "DEALER" && (
        <Tabs defaultValue="profile" className="w-full">
          <TabsList className="grid w-full sm:w-[400px] grid-cols-2 mb-6">
            <TabsTrigger value="profile">Profile & Preferences</TabsTrigger>
            <TabsTrigger value="organization">Organization</TabsTrigger>
          </TabsList>
          
          <TabsContent value="profile" className="mt-0 focus-visible:outline-none">
            {userSettings && (
              <ProfileSettings 
                settings={userSettings} 
                onSave={saveUserSettings} 
                saving={saving} 
              />
            )}
          </TabsContent>
          
          <TabsContent value="organization" className="mt-0 focus-visible:outline-none">
            {orgSettings && (
              <OrganizationSettingsSection 
                settings={orgSettings} 
                onSave={saveOrgSettings} 
                saving={saving} 
              />
            )}
          </TabsContent>
        </Tabs>
      )}

      {roleMode === "MANAGER" && (
        <Tabs defaultValue="station" className="w-full">
          <TabsList className="grid w-full sm:w-[400px] grid-cols-2 mb-6">
            <TabsTrigger value="station">Station Settings</TabsTrigger>
            <TabsTrigger value="profile">My Profile</TabsTrigger>
          </TabsList>
          
          <TabsContent value="station" className="mt-0 focus-visible:outline-none">
            {isStationLoading ? <SectionSkeleton form rows={5} /> : stationSettings ? (
              <StationSettingsSection 
                settings={stationSettings} 
                onSave={async (data) => saveStationSettings(stationSettings.stationId, data)} 
                saving={saving}
                roleMode="MANAGER"
                stationConfig={{
                  dispenserCount: currentStation?.dispenserCount ?? 4,
                  nozzleCount: currentStation?.nozzleCount ?? 8,
                  tankCount: currentStation?.tankCount ?? 3,
                  address: currentStation?.location ?? "NH-65, Hyderabad Highway",
                  city: "Hyderabad",
                  state: "Telangana",
                  postalCode: "500001",
                }}
              />
            ) : (
              <Alert><AlertTitle>No station context active.</AlertTitle></Alert>
            )}
          </TabsContent>

          <TabsContent value="profile" className="mt-0 focus-visible:outline-none">
            {userSettings && (
              <ProfileSettings 
                settings={userSettings} 
                onSave={saveUserSettings} 
                saving={saving} 
              />
            )}
          </TabsContent>
        </Tabs>
      )}

      {roleMode === "ATTENDANT" && (
        <div className="space-y-6">
          {userSettings && (
            <ProfileSettings 
              settings={userSettings} 
              onSave={saveUserSettings} 
              saving={saving} 
            />
          )}
        </div>
      )}
    </div>
  );
}
