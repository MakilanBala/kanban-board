import type { Metadata } from "next";
import ExampleButton from "./exampleButton";

export const metadata: Metadata = {
  title: "About — Kanban Board",
  description: "Learn more about the Kanban board app and its creator.",
};


export default function Page() {
  return (
    <main className="min-h-screen flex items-center justify-center bg-gray-100">
      <div className="bg-white rounded-xl shadow-lg p-6 w-80 text-center">
        <div className="mx-auto h-20 w-20 rounded-full bg-blue-500 flex items-center justify-center text-white text-2xl font-bold">
          MB
        </div>

        <h1 className="mt-4 text-xl font-semibold text-gray-800">
          Makilan B
        </h1>

        <p className="text-sm text-gray-500">
          CS Student · Aspiring Full-Stack Developer
        </p>

        <p className="mt-3 text-sm text-gray-600">
          Building modern web apps with Next.js, TypeScript, and Tailwind.
        </p>
        <ExampleButton />
      </div>
    </main>
  );
}
