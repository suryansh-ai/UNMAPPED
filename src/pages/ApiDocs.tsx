import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Book,
  Key,
  Users,
  Briefcase,
  Database,
  Shield,
  Cloud,
  Copy,
  ExternalLink,
  ArrowRight,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

const apiEndpoints = [
  {
    category: "Authentication",
    icon: Key,
    endpoints: [
      {
        method: "POST",
        path: "auth.signup",
        description: "Create an account (sets session cookie)",
        params: ["email", "password", "name?"],
      },
      {
        method: "POST",
        path: "auth.login",
        description: "Login with email/password (sets session cookie)",
        params: ["email", "password"],
      },
      {
        method: "POST",
        path: "auth.logout",
        description: "Logout (clears session cookie)",
        params: [],
      },
      {
        method: "GET",
        path: "auth.me",
        description: "Get current user profile",
        params: [],
      },
    ],
  },
  {
    category: "Skills",
    icon: Users,
    endpoints: [
      {
        method: "POST",
        path: "skills.extract",
        description: "Extract skills from natural language text",
        params: ["text"],
      },
      {
        method: "GET",
        path: "skills.getProfile",
        description: "Get user's skill profile",
        params: [],
      },
      {
        method: "POST",
        path: "skills.saveProfile",
        description: "Create or update skill profile",
        params: ["rawSkillsInput", "extractedSkills", "country?", "region?"],
      },
    ],
  },
  {
    category: "Risk Assessment",
    icon: Shield,
    endpoints: [
      {
        method: "GET",
        path: "risk.assess",
        description: "Get automation risk assessment for user's skills",
        params: [],
      },
      {
        method: "POST",
        path: "risk.run",
        description: "Run new risk assessment",
        params: ["profileId?"],
      },
    ],
  },
  {
    category: "Opportunities",
    icon: Briefcase,
    endpoints: [
      {
        method: "GET",
        path: "opportunity.list",
        description: "List all opportunities with optional filters",
        params: ["type?", "sector?", "country?", "limit?"],
      },
      {
        method: "GET",
        path: "opportunity.matchForUser",
        description: "Get opportunities matched to user's profile",
        params: [],
      },
      {
        method: "POST",
        path: "opportunity.updateMatchStatus",
        description: "Save an opportunity to user's list",
        params: ["matchId", "status"],
      },
    ],
  },
  {
    category: "Resources & Real Data",
    icon: Cloud,
    endpoints: [
      {
        method: "GET",
        path: "resources.catalog",
        description: "List free public data sources used by the app",
        params: [],
      },
      {
        method: "GET",
        path: "resources.countryProfile",
        description: "Country metadata via REST Countries",
        params: ["country"],
      },
      {
        method: "GET",
        path: "resources.educationSignals",
        description: "Education signals via World Bank",
        params: ["country"],
      },
      {
        method: "GET",
        path: "resources.laborSignals",
        description: "Labor market signals via World Bank",
        params: ["country"],
      },
      {
        method: "GET",
        path: "finance.rates",
        description: "FX rates (cached)",
        params: ["base?"],
      },
      {
        method: "GET",
        path: "finance.convert",
        description: "FX conversion (cached)",
        params: ["amount", "from", "to"],
      },
      {
        method: "GET",
        path: "weather.geocode",
        description: "City → lat/lon search",
        params: ["query", "limit?"],
      },
      {
        method: "GET",
        path: "weather.current",
        description: "Current weather",
        params: ["lat", "lon"],
      },
      {
        method: "GET",
        path: "weather.forecast",
        description: "Hourly/daily forecast",
        params: ["lat", "lon", "days?"],
      },
      {
        method: "GET",
        path: "news.search",
        description: "News search via GDELT (cached)",
        params: ["q", "maxRecords?", "from?", "to?"],
      },
      {
        method: "GET",
        path: "jobs.search",
        description: "Remote jobs search via Remotive (cached)",
        params: ["query?", "category?", "limit?"],
      },
    ],
  },
  {
    category: "Admin & Datasets",
    icon: Database,
    endpoints: [
      {
        method: "GET",
        path: "admin.dashboard",
        description: "Get admin dashboard data",
        params: [],
      },
      {
        method: "POST",
        path: "dataset.create",
        description: "Create dataset metadata (upload file separately)",
        params: ["name", "type", "country?", "language?"],
      },
      {
        method: "POST",
        path: "admin.seedData",
        description: "Seed demo data for testing",
        params: [],
      },
    ],
  },
];

const codeExamples = {
  javascript: `// tRPC is exposed at /api/trpc (cookie-based auth)
//
// In this repo, the recommended way is using the generated client already wired
// in the frontend (see src/providers/trpc.ts). Example usage:
//
// const signup = await trpc.auth.signup.mutate({ email, password, name })
// const me = await trpc.auth.me.query()
//
// Real data examples:
// const fx = await trpc.finance.convert.query({ amount: 100, from: "USD", to: "INR" })
// const geo = await trpc.weather.geocode.query({ query: "Nairobi" })
// const current = await trpc.weather.current.query({ lat: -1.286, lon: 36.817 })
// const news = await trpc.news.search.query({ q: "agriculture Kenya", maxRecords: 10 })
// const jobs = await trpc.jobs.search.query({ query: "data analyst", limit: 10 })`,
  python: `# This backend uses tRPC over HTTP at /api/trpc.
# If you want to call it from Python, you can POST JSON to:
#   http://localhost:5173/api/trpc/<procedurePath>
# Example:
#   /api/trpc/finance.convert?batch=1
# For most users, the intended client is the web frontend in this repo.`,
  curl: `# Example: FX convert (tRPC)
# Note: auth is cookie-based; for public endpoints you can call directly.
curl "http://localhost:5173/api/trpc/finance.convert?input=%7B%22amount%22%3A100%2C%22from%22%3A%22USD%22%2C%22to%22%3A%22INR%22%7D"`,
};

export default function ApiDocs() {
  const [activeTab, setActiveTab] = useState<"javascript" | "python" | "curl">("javascript");

  const copyCode = () => {
    navigator.clipboard.writeText(codeExamples[activeTab]);
    toast.success("Code copied to clipboard!");
  };

  return (
    <div className="max-w-5xl mx-auto space-y-8">
      {/* Header */}
      <div className="text-center space-y-4">
        <Badge className="bg-indigo-100 text-indigo-800 border-indigo-200">
          API Documentation
        </Badge>
        <h1 className="text-3xl sm:text-4xl font-bold text-slate-900">
          UNMAPPED API Reference
        </h1>
        <p className="text-lg text-slate-600 max-w-2xl mx-auto">
          Integrate UNMAPPED's skills infrastructure into your applications. 
          Built for NGOs, governments, and development organizations.
        </p>
      </div>

      {/* Quick Start */}
      <Card className="border-indigo-200 bg-indigo-50/50">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Book className="h-5 w-5 text-indigo-600" />
            Quick Start
          </CardTitle>
          <CardDescription>
            Get started with the UNMAPPED API in 3 simple steps.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-start gap-3">
            <div className="h-6 w-6 rounded-full bg-indigo-600 text-white flex items-center justify-center text-sm font-bold shrink-0">
              1
            </div>
            <div>
              <p className="font-medium text-slate-900">Get your API key</p>
              <p className="text-sm text-slate-600">Contact our team to request API access for your organization.</p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <div className="h-6 w-6 rounded-full bg-indigo-600 text-white flex items-center justify-center text-sm font-bold shrink-0">
              2
            </div>
            <div>
              <p className="font-medium text-slate-900">Make your first request</p>
              <p className="text-sm text-slate-600">Use the code examples below to start integrating.</p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <div className="h-6 w-6 rounded-full bg-indigo-600 text-white flex items-center justify-center text-sm font-bold shrink-0">
              3
            </div>
            <div>
              <p className="font-medium text-slate-900">Deploy to production</p>
              <p className="text-sm text-slate-600">Scale your integration with our enterprise support.</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Code Examples */}
      <Card className="border-slate-200">
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Code Examples</CardTitle>
            <Button variant="outline" size="sm" onClick={copyCode} className="gap-2">
              <Copy className="h-3.5 w-3.5" />
              Copy
            </Button>
          </div>
          <div className="flex gap-2 mt-4">
            {(["javascript", "python", "curl"] as const).map((lang) => (
              <Button
                key={lang}
                variant={activeTab === lang ? "default" : "outline"}
                size="sm"
                onClick={() => setActiveTab(lang)}
                className={activeTab === lang ? "bg-indigo-600 hover:bg-indigo-700" : ""}
              >
                {lang === "javascript" ? "JavaScript" : lang === "python" ? "Python" : "cURL"}
              </Button>
            ))}
          </div>
        </CardHeader>
        <CardContent>
          <pre className="bg-slate-900 text-slate-50 p-4 rounded-lg overflow-x-auto text-sm">
            <code>{codeExamples[activeTab]}</code>
          </pre>
        </CardContent>
      </Card>

      {/* API Endpoints */}
      <div className="space-y-6">
        <h2 className="text-2xl font-bold text-slate-900">API Endpoints</h2>
        
        {apiEndpoints.map((category) => {
          const Icon = category.icon;
          return (
            <Card key={category.category} className="border-slate-200">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Icon className="h-5 w-5 text-indigo-600" />
                  {category.category}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {category.endpoints.map((endpoint) => (
                  <div key={`${endpoint.method}-${endpoint.path}`} className="p-4 bg-slate-50 rounded-lg border border-slate-200">
                    <div className="flex items-center gap-3 flex-wrap">
                      <Badge className={
                        endpoint.method === "GET" ? "bg-emerald-100 text-emerald-800" :
                        endpoint.method === "POST" ? "bg-indigo-100 text-indigo-800" :
                        "bg-slate-100 text-slate-800"
                      }>
                        {endpoint.method}
                      </Badge>
                      <code className="text-sm font-mono text-slate-700">{endpoint.path}</code>
                    </div>
                    <p className="text-sm text-slate-600 mt-2">{endpoint.description}</p>
                    {endpoint.params.length > 0 && (
                      <div className="mt-2">
                        <p className="text-xs text-slate-500">Parameters: {endpoint.params.join(", ")}</p>
                      </div>
                    )}
                  </div>
                ))}
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Rate Limits & Support */}
      <div className="grid md:grid-cols-2 gap-6">
        <Card className="border-slate-200">
          <CardHeader>
            <CardTitle>Rate Limits</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex justify-between p-2 bg-slate-50 rounded">
              <span className="text-sm text-slate-600">Free Tier</span>
              <span className="text-sm font-medium">100 requests/day</span>
            </div>
            <div className="flex justify-between p-2 bg-slate-50 rounded">
              <span className="text-sm text-slate-600">Organization</span>
              <span className="text-sm font-medium">10,000 requests/day</span>
            </div>
            <div className="flex justify-between p-2 bg-slate-50 rounded">
              <span className="text-sm text-slate-600">Enterprise</span>
              <span className="text-sm font-medium">Unlimited</span>
            </div>
          </CardContent>
        </Card>

        <Card className="border-slate-200">
          <CardHeader>
            <CardTitle>Support & Resources</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <a
              href="https://docs.unmapped.dev"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-between p-2 bg-slate-50 rounded hover:bg-slate-100 transition-colors"
            >
              <span className="text-sm text-slate-700">Documentation</span>
              <ArrowRight className="h-4 w-4 text-slate-400" />
            </a>
            <a
              href="https://github.com/unmapped/platform"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-between p-2 bg-slate-50 rounded hover:bg-slate-100 transition-colors"
            >
              <span className="text-sm text-slate-700">GitHub Repository</span>
              <ExternalLink className="h-4 w-4 text-slate-400" />
            </a>
            <a
              href="mailto:support@unmapped.dev"
              className="flex items-center justify-between p-2 bg-slate-50 rounded hover:bg-slate-100 transition-colors"
            >
              <span className="text-sm text-slate-700">Contact Support</span>
              <ExternalLink className="h-4 w-4 text-slate-400" />
            </a>
          </CardContent>
        </Card>
      </div>

      {/* CTA */}
      <Card className="border-indigo-200 bg-indigo-50">
        <CardContent className="p-8 text-center space-y-4">
          <h2 className="text-2xl font-bold text-indigo-900">Ready to Integrate?</h2>
          <p className="text-indigo-700 max-w-md mx-auto">
            Contact our team to get API access for your organization. We offer special pricing for NGOs and government agencies.
          </p>
          <Button
            className="bg-indigo-600 hover:bg-indigo-700 gap-2"
            onClick={() => {
              window.location.href = "mailto:api@unmapped.dev?subject=API%20Access%20Request";
            }}
          >
            Request API Access <ArrowRight className="h-4 w-4" />
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}