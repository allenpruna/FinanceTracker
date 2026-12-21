import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription } from "@/components/ui/card";

export default function NotFound() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-muted/50 px-4">
      <Card className="w-full md:w-[420px] text-center">
        <CardContent className="py-8">
          <h1 className="text-4xl font-bold mb-2">404</h1>
          <CardDescription className="mb-6">
            We couldn&apos;t find that page. The link may be broken or the page may have been removed.
          </CardDescription>
          <Link href="/dashboard">
            <Button className="w-full">Back to Dashboard</Button>
          </Link>
        </CardContent>
      </Card>
    </div>
  );
}
