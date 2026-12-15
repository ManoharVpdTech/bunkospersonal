import Link from "next/link";
import { Building2, Clock, Gauge } from "lucide-react";

export default function AttendantRootPage() {
  return (
    <div className="min-h-screen flex items-center justify-center py-12">
      <div className="text-center">
        <h1 className="text-2xl font-semibold text-gray-900 mb-4">
          Attendant Duty Terminal
        </h1>
        <p className="text-gray-600 mb-8">
          You've been redirected to your duty station. Select a menu option below.
        </p>

        <div className="space-y-4 max-w-md mx-auto">
          <Link
            href="/attendant/dashboard"
            className="group inline-block rounded-md bg-primary-600 px-6 py-3 text-lg font-medium text-white hover:bg-primary-700 transition-colors"
          >
            <span className="flex items-center justify-center gap-2">
              <Building2
                className="h-4 w-4"
                style={{ color: "white" }}
              /> {/* lucide-react Building2 component */}
              Duty Dashboard
            </span>
          </Link>

          <Link
            href="/attendant/shifts"
            className="group inline-block rounded-md bg-secondary-600 px-6 py-3 text-lg font-medium text-white hover:bg-secondary-700 transition-colors"
          >
            <span className="flex items-center justify-center gap-2">
              <Clock
                className="h-4 w-4"
                style={{ color: "white" }}
              /> {/* lucide-react Clock component */}
              My Shifts
            </span>
          </Link>

          <Link
            href="/attendant/meter-readings"
            className="group inline-block rounded-md bg-accent-600 px-6 py-3 text-lg font-medium text-white hover:bg-accent-700 transition-colors"
          >
            <span className="flex items-center justify-center gap-2">
              <Gauge
                className="h-4 w-4"
                style={{ color: "white" }}
              /> {/* lucide-react Gauge component */}
              Shift Work
            </span>
          </Link>
        </div>
      </div>
    </div>
  );
}