import type { Metadata } from "next";
import ExampleButton from "./exampleButton";

import React from 'react';
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  CardFooter,
} from '@/components/ui/card';


export const metadata: Metadata = {
  title: "About — Kanban Board",
  description: "Learn more about the Kanban board app and its creator.",
};


export default function Page() {
  return (
    <Card className="w-full h-full max-w-md flex justify-center flex-col mx-auto">
      <CardHeader>
        <CardTitle>About this app</CardTitle>
        <CardDescription>Simple Kanban demo</CardDescription>
      </CardHeader>

      <CardContent>
        <p className="text-sm text-muted-foreground">
          A minimal card using shadcn/ui components. The button below logs to the
          browser console.
        </p>
      </CardContent>

      <CardFooter>
        <ExampleButton />
      </CardFooter>
    </Card>
  );
}
