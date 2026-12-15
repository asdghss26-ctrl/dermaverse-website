import type { Status, TimeSlot } from "@/lib/schedule";

export type AppointmentStatus = Status;
export interface Appointment {
  id: string;
  patientName: string;
  phone: string;
  concern: string;
  timeSlot: TimeSlot | null;
  preferredTimeSlot: TimeSlot | null;
  preferredDate?: string;
  scheduledDate?: string;
  scheduledTimeSlot: TimeSlot | null;
  status: Status;
  message?: string;
  createdAt?: number;
  updatedAt?: number;
  revision: number;
  archived: boolean;
}
