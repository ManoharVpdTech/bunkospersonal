"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { LogOut, ShieldCheck, Settings, Check, ArrowRightLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Badge } from "@/components/ui/badge";
import { useShell } from "@/components/layout/ShellContext";
import { useAuth } from "@/lib/auth/AuthContext";
import { ROLES } from "@/lib/constants/roles";
import { UserRole } from "@/types/common";
import { ROUTES } from "@/lib/constants/routes";
import { cn } from "@/lib/utils";

const selectableRoles: UserRole[] = [
  "SUPER_ADMIN",
  "DEALER_OWNER",
  "STATION_MANAGER",
  "PUMP_OPERATOR",
];

export function UserMenu({ className }: { className?: string }) {
  const router = useRouter();
  const { user: shellUser, role } = useShell();
  const { user: authUser, logout, isAuthenticated } = useAuth();
  const user = authUser || shellUser;
  const roleInfo = (role && ROLES[role]) || { label: "User", plane: "WEB", description: "", focus: "" };

  const handleSwitchRole = async (targetRole?: UserRole) => {
    await logout();
    if (targetRole) {
      router.push(`${ROUTES.LOGIN}?role=${targetRole}`);
    } else {
      router.push(ROUTES.LOGIN);
    }
  };

  const handleSignOut = async () => {
    await logout();
  };

  if (!isAuthenticated && !authUser) {
    return (
      <Button
        variant="outline"
        size="sm"
        className="h-8 text-xs gap-1.5"
        onClick={() => router.push(ROUTES.LOGIN)}
      >
        Sign In
      </Button>
    );
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="sm"
          className={cn(
            "flex items-center gap-2 pl-2 pr-2.5 h-9 rounded-md hover:bg-muted/70 focus-visible:ring-2 focus-visible:ring-ring select-none",
            className
          )}
          aria-label={`User Account Menu for ${user.fullName} (${roleInfo.label})`}
        >
          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground font-semibold text-xs shadow-2xs">
            {user.fullName.charAt(0) || "U"}
          </div>
          <div className="hidden md:flex flex-col text-left max-w-[130px]">
            <span className="text-xs font-semibold text-foreground leading-tight truncate">
              {user.fullName}
            </span>
            <span className="text-xs text-muted-foreground truncate">
              {roleInfo.label}
            </span>
          </div>
        </Button>
      </DropdownMenuTrigger>

      <DropdownMenuContent className="w-64" align="end">
        <DropdownMenuLabel className="font-normal p-3 bg-muted/20">
          <div className="flex flex-col space-y-1.5">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold text-foreground leading-none truncate">
                {user.fullName}
              </p>
              <Badge
                variant={roleInfo.plane === "CONTROL" ? "secondary" : "default"}
                size="sm"
              >
                {roleInfo.plane} PLANE
              </Badge>
            </div>

            <p className="text-xs text-muted-foreground leading-none truncate">
              {user.email || "No email registered"}
            </p>

            <div className="pt-1 flex items-center gap-1.5">
              <ShieldCheck className="h-3.5 w-3.5 text-primary shrink-0" />
              <span className="text-xs font-medium text-foreground">
                {roleInfo.label}
              </span>
            </div>
            <p className="text-xs text-muted-foreground leading-tight pt-0.5">
              Focus: {roleInfo.focus}
            </p>
          </div>
        </DropdownMenuLabel>

        <DropdownMenuSeparator />

        {/* Role Switching: Clears current session and opens Login page */}
        <DropdownMenuSub>
          <DropdownMenuSubTrigger className="cursor-pointer text-xs">
            <ArrowRightLeft className="h-4 w-4 mr-2 text-primary" />
            <span>Switch Role</span>
          </DropdownMenuSubTrigger>
          <DropdownMenuSubContent className="w-56">
            {selectableRoles.map((r) => {
              const rMeta = ROLES[r];
              const isCurrent = r === role;
              return (
                <DropdownMenuItem
                  key={r}
                  onClick={() => handleSwitchRole(r)}
                  className="flex items-center justify-between cursor-pointer text-xs py-2"
                >
                  <div className="flex flex-col">
                    <span className={cn("font-medium", isCurrent && "font-semibold text-primary")}>
                      {rMeta.label}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {rMeta.plane} Plane
                    </span>
                  </div>
                  {isCurrent && <Check className="h-4 w-4 text-primary shrink-0" />}
                </DropdownMenuItem>
              );
            })}
          </DropdownMenuSubContent>
        </DropdownMenuSub>

        <DropdownMenuItem asChild className="cursor-pointer text-xs">
          <a
            href={
              role === "DEALER_OWNER"
                ? ROUTES.DEALER.SETTINGS
                : role === "STATION_MANAGER"
                ? ROUTES.MANAGER.SETTINGS
                : role === "SUPER_ADMIN"
                ? ROUTES.CONTROL.DASHBOARD
                : ROUTES.ATTENDANT.PROFILE
            }
            className="flex items-center w-full"
          >
            <Settings className="h-4 w-4 mr-2" />
            <span>Settings & Profile</span>
          </a>
        </DropdownMenuItem>

        <DropdownMenuSeparator />

        <DropdownMenuItem
          className="cursor-pointer text-xs text-destructive focus:text-destructive flex items-center"
          onClick={handleSignOut}
        >
          <LogOut className="h-4 w-4 mr-2" />
          <span>Sign Out</span>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
