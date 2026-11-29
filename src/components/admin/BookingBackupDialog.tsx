import { useState } from "react";
import { Download, HardDriveDownload, Loader2, Mail } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { adminBookingApi } from "@/lib/bookingApi";
import { restaurantNow } from "@/lib/bookingSlots";

/** Off-server copy of upcoming reservations: download a CSV now, or email it (also sent automatically every morning). */
export function BookingBackupDialog() {
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [from, setFrom] = useState(() => restaurantNow().date);
  const [busy, setBusy] = useState<"download" | "email" | null>(null);

  const run = async (kind: "download" | "email") => {
    setBusy(kind);
    try {
      if (kind === "download") {
        await adminBookingApi.downloadBackup(from);
        toast({ title: "Backup downloaded", description: `Bookings from ${from} onwards.` });
      } else {
        const result = await adminBookingApi.emailBackup(from);
        toast({ title: "Backup emailed", description: `${result.count} booking(s) sent to ${result.sentTo.join(", ")}.` });
      }
    } catch (error) {
      toast({ title: "Backup failed", description: error instanceof Error ? error.message : "Please try again.", variant: "destructive" });
    } finally {
      setBusy(null);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" className="rounded-full">
          <HardDriveDownload className="mr-2 h-4 w-4" />Backup
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-md rounded-3xl">
        <DialogHeader>
          <DialogTitle>Reservation backup</DialogTitle>
          <DialogDescription>
            A copy of pending and confirmed bookings, to keep seating guests if the website is down. It opens in Excel or Google Sheets.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-1.5">
          <Label htmlFor="backup-from">Bookings from</Label>
          <Input id="backup-from" type="date" value={from} onChange={(event) => setFrom(event.target.value || restaurantNow().date)} className="h-11 rounded-xl" />
        </div>
        <div className="grid gap-2 sm:grid-cols-2">
          <Button className="h-11 rounded-xl bg-[#713a2e] hover:bg-[#5e2f25]" disabled={busy !== null} onClick={() => void run("download")}>
            {busy === "download" ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Download className="mr-2 h-4 w-4" />}Download CSV
          </Button>
          <Button variant="outline" className="h-11 rounded-xl" disabled={busy !== null} onClick={() => void run("email")}>
            {busy === "email" ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Mail className="mr-2 h-4 w-4" />}Email it now
          </Button>
        </div>
        <p className="rounded-2xl bg-[#faf5ec] px-3 py-2.5 text-xs leading-5 text-[#6b5146]">
          The same backup (bookings from today onwards) is emailed to the restaurant automatically every morning at 07:00, so the latest copy is always in the inbox.
        </p>
      </DialogContent>
    </Dialog>
  );
}
