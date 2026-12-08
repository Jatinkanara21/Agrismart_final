export interface ServiceErrorRecord {
  id: number;
  timestamp: string;
  service: string;
  method: string;
  path: string;
  statusCode: number;
  message: string;
}

export interface PlatformAdvisory {
  id: number;
  title: string;
  message: string;
  region: string;
  severity: "info" | "warning" | "urgent";
  createdAt: string;
  createdBy: string;
}

const MAX_ERRORS = 100;
let errorSeq = 0;
const errorLog: ServiceErrorRecord[] = [];

let advisorySeq = 2;
const advisories: PlatformAdvisory[] = [
  {
    id: 1,
    title: "Gujarat Soil Health Verification Reminder",
    message: "Always verify NPK and pH values with a local Soil Health Card or KVK lab before applying basal fertilizer doses.",
    region: "Gujarat",
    severity: "info",
    createdAt: new Date().toISOString(),
    createdBy: "System Default",
  },
  {
    id: 2,
    title: "Official Mandi Feed Requirement",
    message: "Live government AGMARKNET rates require DATA_GOV_IN_API_KEY on the backend server. Historical multi-month forecasts can be computed from verified AGMARKNET CSV imports.",
    region: "All India",
    severity: "info",
    createdAt: new Date().toISOString(),
    createdBy: "System Default",
  },
];

export function recordServiceError(entry: Omit<ServiceErrorRecord, "id" | "timestamp">): ServiceErrorRecord {
  errorSeq += 1;
  const record: ServiceErrorRecord = {
    id: errorSeq,
    timestamp: new Date().toISOString(),
    ...entry,
  };
  errorLog.unshift(record);
  if (errorLog.length > MAX_ERRORS) {
    errorLog.length = MAX_ERRORS;
  }
  return record;
}

export function listServiceErrors(): ServiceErrorRecord[] {
  return [...errorLog];
}

export function listAdvisories(): PlatformAdvisory[] {
  return [...advisories];
}

export function createAdvisory(input: Omit<PlatformAdvisory, "id" | "createdAt">): PlatformAdvisory {
  advisorySeq += 1;
  const item: PlatformAdvisory = {
    id: advisorySeq,
    createdAt: new Date().toISOString(),
    ...input,
  };
  advisories.unshift(item);
  return item;
}

export function deleteAdvisory(id: number): boolean {
  const idx = advisories.findIndex((a) => a.id === id);
  if (idx < 0) return false;
  advisories.splice(idx, 1);
  return true;
}
