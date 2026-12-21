import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function HomePage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-muted/50 px-4">
      <div className="max-w-xl text-center">
        <h1 className="text-3xl font-bold mb-4">FinTrack</h1>
        <p className="text-lg text-muted-foreground mb-8">
          Personal Finance & Expense Tracker — manage your money, track your spending, and reach your savings goals.
        </p>
        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <Link href="/auth/login">
            <Button className="w-full sm:w-auto">Sign in</Button>
          </Link>
          <Link href="/auth/register">
            <Button className="w-full sm:w-auto" variant="outline">
              Create account
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
