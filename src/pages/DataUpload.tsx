import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/hooks/useAuth";
import {
  activateDemoDataset,
  createDemoDataset,
  deleteDemoDataset,
  getDemoDatasetById,
  getDemoDatasets,
  updateDemoDataset,
  type DemoDataset,
} from "@/lib/demo-data";
import { trpc } from "@/providers/trpc";
import { toast } from "sonner";
import {
  Database,
  Upload,
  ArrowRight,
  ArrowLeft,
  Loader2,
  CheckCircle2,
  AlertTriangle,
  FileSpreadsheet,
  Settings,
  MapPin,
  Play,
  Eye,
  Trash2,
} from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

const TARGET_FIELDS = [
  { value: "title", label: "Title / Job Name", required: false },
  { value: "description", label: "Description", required: false },
  { value: "sector", label: "Sector", required: false },
  { value: "occupation_code", label: "Occupation Code", required: false },
  { value: "wage_min", label: "Minimum Wage", required: false },
  { value: "wage_max", label: "Maximum Wage", required: false },
  { value: "wage_currency", label: "Wage Currency", required: false },
  { value: "wage_period", label: "Wage Period", required: false },
  { value: "location", label: "Location", required: false },
  { value: "country", label: "Country", required: false },
  { value: "entry_feasibility", label: "Entry Feasibility", required: false },
  { value: "sector_growth", label: "Sector Growth", required: false },
  { value: "required_skills", label: "Required Skills", required: false },
  { value: "required_education", label: "Required Education", required: false },
  { value: "years_experience", label: "Years Experience", required: false },
  { value: "type", label: "Opportunity Type", required: false },
  { value: "name", label: "Name", required: false },
  { value: "code", label: "Code", required: false },
  { value: "category", label: "Category", required: false },
  { value: "parent_code", label: "Parent Code", required: false },
  { value: "level", label: "Level", required: false },
  { value: "risk_score", label: "Risk Score", required: false },
  { value: "task_name", label: "Task Name", required: false },
  { value: "automation_probability", label: "Automation Probability", required: false },
  { value: "ignore", label: "— Ignore Column —", required: false },
];

export default function DataUpload() {
  const { user, isDemo } = useAuth();
  const isAdmin = user?.role === "admin";

  const [step, setStep] = useState<"list" | "create" | "upload" | "map" | "validate">("list");
  const [selectedDataset, setSelectedDataset] = useState<number | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [previewData, setPreviewData] = useState<any>(null);
  const [mappings, setMappings] = useState<Record<string, string>>({});
  const [datasetName, setDatasetName] = useState("");
  const [datasetType, setDatasetType] = useState<string>("");
  const [datasetCountry, setDatasetCountry] = useState("");

  const [, setDemoRefresh] = useState(0);
  const [demoValidationResult, setDemoValidationResult] = useState<{ valid: boolean; errors: string[]; totalRows: number; invalidRows: number } | null>(null);

  const { data: datasetsData, isLoading, refetch } = trpc.dataset.list.useQuery(undefined, {
    enabled: isAdmin && !isDemo,
  });
  const datasets = isDemo ? getDemoDatasets() : datasetsData;
  const createDataset = trpc.dataset.create.useMutation();
  const setMappingsMutation = trpc.dataset.setMappings.useMutation();
  const validateMutation = trpc.dataset.validate.useMutation();
  const activateMutation = trpc.dataset.activate.useMutation();
  const deleteMutation = trpc.dataset.delete.useMutation();

  const handleCreate = async () => {
    if (!datasetName || !datasetType) {
      toast.error("Name and type are required");
      return;
    }
    try {
      if (isDemo) {
        const created = createDemoDataset({
          name: datasetName,
          type: datasetType,
          country: datasetCountry || undefined,
        });
        setSelectedDataset(created.id);
        setDemoRefresh((prev) => prev + 1);
      } else {
        const result = await createDataset.mutateAsync({
          name: datasetName,
          type: datasetType as any,
          country: datasetCountry || undefined,
        });
        setSelectedDataset(result.id);
      }

      toast.success("Dataset created");
      setStep("upload");
    } catch (err: any) {
      toast.error(err.message || "Failed to create");
    }
  };

  const handleUpload = async () => {
    if (!file || !selectedDataset) {
      toast.error("Select a file");
      return;
    }
    try {
      setUploadProgress(50);
      if (isDemo) {
        const text = await file.text();
        const isJson = file.name.toLowerCase().endsWith(".json");
        const rows: Record<string, unknown>[] = isJson
          ? Array.isArray(JSON.parse(text))
            ? (JSON.parse(text) as Record<string, unknown>[])
            : [JSON.parse(text) as Record<string, unknown>]
          : text
              .split(/\r?\n/)
              .filter((line) => line.trim().length > 0)
              .slice(1)
              .map((line) => {
                const headers = text.split(/\r?\n/)[0].split(",").map((h) => h.trim());
                const values = line.split(",");
                return headers.reduce((acc, header, idx) => {
                  acc[header] = (values[idx] ?? "").trim();
                  return acc;
                }, {} as Record<string, unknown>);
              });

        const headers = rows.length > 0 ? Object.keys(rows[0]) : [];
        const data = {
          success: true,
          rowCount: rows.length,
          headers,
          preview: rows.slice(0, 5),
        };

        updateDemoDataset(selectedDataset, {
          rowCount: rows.length,
          format: isJson ? "json" : "csv",
          status: "uploaded",
          headers,
          previewRows: rows.slice(0, 20),
        });
        setDemoRefresh((prev) => prev + 1);
        setUploadProgress(100);
        toast.success(`Uploaded ${data.rowCount} rows`);
        setPreviewData(data);

        const initialMappings: Record<string, string> = {};
        data.headers.forEach((h: string) => {
          const match = TARGET_FIELDS.find((f) => f.value === h.toLowerCase().replace(/\s+/g, "_"));
          initialMappings[h] = match ? match.value : "ignore";
        });
        setMappings(initialMappings);
        setStep("map");
      } else {
        const formData = new FormData();
        formData.append("file", file);
        const res = await fetch(`/api/upload/${selectedDataset}`, {
          method: "POST",
          body: formData,
        });
        const data = await res.json();
        setUploadProgress(100);

        if (data.success) {
          toast.success(`Uploaded ${data.rowCount} rows`);
          setPreviewData(data);
          // Auto-init mappings with ignore default
          const initialMappings: Record<string, string> = {};
          data.headers.forEach((h: string) => {
            const match = TARGET_FIELDS.find((f) => f.value === h.toLowerCase().replace(/\s+/g, "_"));
            initialMappings[h] = match ? match.value : "ignore";
          });
          setMappings(initialMappings);
          setStep("map");
        } else {
          toast.error(data.error || "Upload failed");
        }
      }
    } catch {
      toast.error("Upload failed");
    } finally {
      setUploadProgress(0);
    }
  };

  const handleSaveMappings = async () => {
    if (!selectedDataset) return;
    const mappingList = Object.entries(mappings)
      .filter(([, target]) => target !== "ignore")
      .map(([source, target]) => ({ sourceColumn: source, targetField: target }));

    try {
      if (isDemo) {
        updateDemoDataset(selectedDataset, { status: "mapped" });
        setDemoRefresh((prev) => prev + 1);
      } else {
        await setMappingsMutation.mutateAsync({ datasetId: selectedDataset, mappings: mappingList });
      }
      toast.success("Mappings saved");
      setStep("validate");
    } catch (err: any) {
      toast.error(err.message || "Failed to save mappings");
    }
  };

  const handleValidate = async () => {
    if (!selectedDataset) return;
    try {
      const result = isDemo
        ? { valid: true, errors: [] as string[], totalRows: previewData?.rowCount ?? 0, invalidRows: 0 }
        : await validateMutation.mutateAsync({ id: selectedDataset });

      if (isDemo) {
        updateDemoDataset(selectedDataset, { status: "validated" });
        setDemoValidationResult(result);
        setDemoRefresh((prev) => prev + 1);
      }

      if (result.valid) {
        toast.success("Validation passed");
      } else {
        toast.error(`${result.invalidRows} invalid rows found`);
      }
      if (!isDemo) {
        refetch();
      }
    } catch (err: any) {
      toast.error(err.message || "Validation failed");
    }
  };

  const handleActivate = async (id: number) => {
    try {
      if (isDemo) {
        activateDemoDataset(id);
        setDemoRefresh((prev) => prev + 1);
      } else {
        await activateMutation.mutateAsync({ id });
      }
      toast.success("Dataset activated");
      if (!isDemo) {
        refetch();
      }
    } catch (err: any) {
      toast.error(err.message || "Activation failed");
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm("Delete this dataset and all its data?")) return;
    try {
      if (isDemo) {
        deleteDemoDataset(id);
        setDemoRefresh((prev) => prev + 1);
      } else {
        await deleteMutation.mutateAsync({ id });
      }
      toast.success("Dataset deleted");
      if (!isDemo) {
        refetch();
      }
    } catch (err: any) {
      toast.error(err.message || "Delete failed");
    }
  };

  // ─── LIST VIEW ──────────────────────────────────────────────────────────────
  if (step === "list") {
    return (
      <div className="max-w-5xl mx-auto space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Data Management</h1>
            <p className="text-sm text-slate-600">Upload, map, validate, and activate datasets.</p>
          </div>
          <Button onClick={() => setStep("create")} className="bg-indigo-600 hover:bg-indigo-700 gap-2">
            <Upload className="h-4 w-4" />
            New Dataset
          </Button>
        </div>

        {isLoading ? (
          <div className="space-y-3">
            <Skeleton className="h-20 w-full" />
            <Skeleton className="h-20 w-full" />
          </div>
        ) : (
          <div className="grid gap-3">
            {datasets?.map((ds: DemoDataset) => (
              <Card key={ds.id} className="border-slate-200">
                <CardContent className="p-4 flex flex-col sm:flex-row sm:items-center gap-4">
                  <div className="flex items-center gap-3 flex-1">
                    <div className="h-10 w-10 rounded-lg bg-indigo-50 flex items-center justify-center">
                      <FileSpreadsheet className="h-5 w-5 text-indigo-600" />
                    </div>
                    <div className="min-w-0">
                      <p className="font-semibold text-slate-900 truncate">{ds.name}</p>
                      <div className="flex items-center gap-2 text-xs text-slate-500">
                        <span className="capitalize">{ds.type.replace("_", " ")}</span>
                        <span>•</span>
                        <span>{ds.rowCount} rows</span>
                        <span>•</span>
                        <span>{ds.country || "Global"}</span>
                        <span>•</span>
                        <span className="uppercase">{ds.format}</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 flex-wrap">
                    <Badge
                      variant={ds.status === "active" ? "default" : "outline"}
                      className={
                        ds.status === "active"
                          ? "bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100"
                          : ds.status === "error"
                          ? "text-red-700 border-red-200"
                          : "text-amber-700 border-amber-200"
                      }
                    >
                      {ds.status}
                    </Badge>
                    {ds.isActive && (
                      <Badge className="bg-emerald-50 text-emerald-700 border-emerald-200">Active</Badge>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    {ds.status === "validated" && isAdmin && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleActivate(ds.id)}
                        className="gap-1.5"
                      >
                        <Play className="h-3.5 w-3.5" />
                        Activate
                      </Button>
                    )}
                    <Dialog>
                      <DialogTrigger asChild>
                        <Button size="sm" variant="ghost" className="gap-1.5 text-slate-500">
                          <Eye className="h-3.5 w-3.5" />
                          Preview
                        </Button>
                      </DialogTrigger>
                      <DialogContent className="max-w-3xl max-h-[80vh] overflow-auto">
                        <DialogHeader>
                          <DialogTitle>{ds.name} Preview</DialogTitle>
                        </DialogHeader>
                        <DatasetPreview datasetId={ds.id} isDemo={isDemo} />
                      </DialogContent>
                    </Dialog>
                    {isAdmin && (
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => handleDelete(ds.id)}
                        className="text-red-500 hover:text-red-600 hover:bg-red-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
            {datasets?.length === 0 && (
              <Card className="border-slate-200">
                <CardContent className="p-8 text-center space-y-3">
                  <Database className="h-10 w-10 text-slate-300 mx-auto" />
                  <p className="text-slate-600">No datasets yet. Create one to get started.</p>
                  <Button onClick={() => setStep("create")} className="bg-indigo-600 hover:bg-indigo-700">
                    Create Dataset
                  </Button>
                </CardContent>
              </Card>
            )}
          </div>
        )}
      </div>
    );
  }

  // ─── CREATE VIEW ────────────────────────────────────────────────────────────
  if (step === "create") {
    return (
      <div className="max-w-lg mx-auto space-y-6">
        <Button variant="ghost" onClick={() => setStep("list")} className="gap-2">
          <ArrowLeft className="h-4 w-4" />
          Back to Datasets
        </Button>

        <Card className="border-slate-200">
          <CardHeader>
            <CardTitle>Create New Dataset</CardTitle>
            <CardDescription>Define the dataset before uploading your file.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label>Dataset Name</Label>
              <Input
                placeholder="e.g. Kenya Labor Market 2024"
                value={datasetName}
                onChange={(e) => setDatasetName(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label>Dataset Type</Label>
              <Select value={datasetType} onValueChange={setDatasetType}>
                <SelectTrigger>
                  <SelectValue placeholder="Select type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="skills_taxonomy">Skills Taxonomy</SelectItem>
                  <SelectItem value="labor_market">Labor Market Data</SelectItem>
                  <SelectItem value="automation_risk">Automation Risk</SelectItem>
                  <SelectItem value="education">Education Data</SelectItem>
                  <SelectItem value="population">Population Data</SelectItem>
                  <SelectItem value="occupation_wages">Occupation Wages</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label className="flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5" />
                Country (optional)
              </Label>
              <Input
                placeholder="e.g. Kenya, India, Brazil"
                value={datasetCountry}
                onChange={(e) => setDatasetCountry(e.target.value)}
              />
            </div>
            <Button
              onClick={handleCreate}
              disabled={createDataset.isPending}
              className="w-full bg-indigo-600 hover:bg-indigo-700 gap-2"
            >
              {createDataset.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <ArrowRight className="h-4 w-4" />}
              Continue to Upload
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  // ─── UPLOAD VIEW ────────────────────────────────────────────────────────────
  if (step === "upload") {
    return (
      <div className="max-w-lg mx-auto space-y-6">
        <Button variant="ghost" onClick={() => setStep("list")} className="gap-2">
          <ArrowLeft className="h-4 w-4" />
          Back
        </Button>

        <Card className="border-slate-200">
          <CardHeader>
            <CardTitle>Upload File</CardTitle>
            <CardDescription>Upload a CSV or JSON file containing your data.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="border-2 border-dashed border-slate-300 rounded-xl p-8 text-center space-y-3 hover:border-indigo-400 transition-colors">
              <Upload className="h-10 w-10 text-slate-400 mx-auto" />
              <div>
                <p className="text-sm font-medium text-slate-700">Drag & drop or click to browse</p>
                <p className="text-xs text-slate-500 mt-1">CSV or JSON files up to 50MB</p>
              </div>
              <Input
                type="file"
                accept=".csv,.json"
                onChange={(e) => setFile(e.target.files?.[0] ?? null)}
                className="w-full"
              />
              {file && (
                <div className="flex items-center gap-2 text-sm text-slate-600 justify-center">
                  <FileSpreadsheet className="h-4 w-4" />
                  {file.name} ({(file.size / 1024).toFixed(1)} KB)
                </div>
              )}
            </div>

            {uploadProgress > 0 && (
              <div className="space-y-1">
                <Progress value={uploadProgress} />
                <p className="text-xs text-slate-500 text-center">Uploading...</p>
              </div>
            )}

            <Button
              onClick={handleUpload}
              disabled={!file || uploadProgress > 0}
              className="w-full bg-indigo-600 hover:bg-indigo-700 gap-2"
            >
              {uploadProgress > 0 ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
              Upload & Parse
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  // ─── MAP VIEW ──────────────────────────────────────────────────────────────
  if (step === "map") {
    return (
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <Button variant="ghost" onClick={() => setStep("list")} className="gap-2">
            <ArrowLeft className="h-4 w-4" />
            Back
          </Button>
          <span className="text-sm text-slate-500">Step 3 of 4: Column Mapping</span>
        </div>

        <Card className="border-slate-200">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Settings className="h-5 w-5 text-indigo-600" />
              Map Columns
            </CardTitle>
            <CardDescription>
              Match each column from your file to the system's fields. Set unused columns to "Ignore".
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-3">
              {previewData?.headers?.map((header: string) => (
                <div
                  key={header}
                  className="flex flex-col sm:flex-row sm:items-center gap-3 p-3 rounded-lg border border-slate-200"
                >
                  <div className="sm:w-48">
                    <p className="font-medium text-slate-900">{header}</p>
                    <p className="text-xs text-slate-500">
                      Sample: {String(previewData.preview[0]?.[header] ?? "—").slice(0, 40)}
                    </p>
                  </div>
                  <ArrowRight className="hidden sm:block h-4 w-4 text-slate-300" />
                  <Select
                    value={mappings[header] || "ignore"}
                    onValueChange={(val) => setMappings((prev) => ({ ...prev, [header]: val }))}
                  >
                    <SelectTrigger className="sm:w-64">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {TARGET_FIELDS.map((field) => (
                        <SelectItem key={field.value} value={field.value}>
                          {field.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {mappings[header] && mappings[header] !== "ignore" && (
                    <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" />
                  )}
                </div>
              ))}
            </div>

            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setStep("upload")}>
                Back
              </Button>
              <Button
                onClick={handleSaveMappings}
                disabled={setMappingsMutation.isPending}
                className="bg-indigo-600 hover:bg-indigo-700 gap-2"
              >
                {setMappingsMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <ArrowRight className="h-4 w-4" />}
                Save & Validate
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  // ─── VALIDATE VIEW ────────────────────────────────────────────────────────
  if (step === "validate") {
    const validationResult = validateMutation.data ?? demoValidationResult;
    const validationPassed = validationResult?.valid ?? false;
    const validationErrors = validationResult?.errors ?? [];
    const totalRows = validationResult?.totalRows ?? 0;
    const invalidRows = validationResult?.invalidRows ?? 0;
    const canActivate = validationPassed && !!selectedDataset;

    return (
      <div className="max-w-lg mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <Button variant="ghost" onClick={() => setStep("list")} className="gap-2">
            <ArrowLeft className="h-4 w-4" />
            Back
          </Button>
          <span className="text-sm text-slate-500">Step 4 of 4: Validate</span>
        </div>

        <Card className="border-slate-200">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CheckCircle2 className="h-5 w-5 text-emerald-600" />
              Validate & Activate
            </CardTitle>
            <CardDescription>
              Check data quality before activating the dataset.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <Button
              onClick={handleValidate}
              disabled={validateMutation.isPending}
              variant="outline"
              className="w-full gap-2"
            >
              {validateMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
              Run Validation
            </Button>

            {validationResult && (
              <div className={`p-4 rounded-lg border ${validationPassed ? "bg-emerald-50 border-emerald-200" : "bg-amber-50 border-amber-200"}`}>
                <div className="flex items-start gap-3">
                  {validationPassed ? (
                    <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0" />
                  ) : (
                    <AlertTriangle className="h-5 w-5 text-amber-600 shrink-0" />
                  )}
                  <div>
                    <p className={`font-semibold ${validationPassed ? "text-emerald-800" : "text-amber-800"}`}>
                      {validationPassed ? "Validation Passed" : "Validation Issues Found"}
                    </p>
                    <p className="text-sm text-slate-600 mt-1">
                      Total rows: {totalRows} • Invalid: {invalidRows}
                    </p>
                    {validationErrors.length > 0 && (
                      <ul className="mt-2 space-y-1">
                        {validationErrors.map((err: string, i: number) => (
                          <li key={i} className="text-xs text-amber-700 flex items-start gap-1">
                            <AlertTriangle className="h-3 w-3 mt-0.5 shrink-0" />
                            {err}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>
              </div>
            )}

            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setStep("map")}>
                Edit Mappings
              </Button>
              {isAdmin && (
                <Button
                  onClick={() => selectedDataset && handleActivate(selectedDataset)}
                  disabled={activateMutation.isPending || !canActivate}
                  className="bg-emerald-600 hover:bg-emerald-700 gap-2"
                >
                  {activateMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}
                  Activate Dataset
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return null;
}

// ─── DATASET PREVIEW COMPONENT ──────────────────────────────────────────────
function DatasetPreview({ datasetId, isDemo }: { datasetId: number; isDemo: boolean }) {
  const { data, isLoading } = trpc.dataset.get.useQuery(
    { id: datasetId },
    { enabled: !isDemo },
  );

  if (isDemo) {
    const ds = getDemoDatasetById(datasetId);
    const previewRows = ds?.previewRows ?? [];
    if (!previewRows.length) {
      return <p className="text-sm text-slate-500">No preview data.</p>;
    }
    const headers = ds?.headers ?? Object.keys(previewRows[0]);
    return (
      <div className="overflow-x-auto">
        <table className="w-full text-xs">
          <thead>
            <tr className="border-b border-slate-200">
              {headers.map((h) => (
                <th key={h} className="text-left py-2 px-2 font-medium text-slate-500 whitespace-nowrap">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {previewRows.map((row, idx) => (
              <tr key={idx} className="border-b border-slate-100">
                {headers.map((h) => (
                  <td key={h} className="py-1.5 px-2 text-slate-700 whitespace-nowrap max-w-[200px] truncate">
                    {String(row[h] ?? "—")}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  if (isLoading) return <Skeleton className="h-48 w-full" />;
  if (!data?.preview?.length) return <p className="text-sm text-slate-500">No preview data.</p>;

  const headers = Object.keys(data.preview[0].rowData as Record<string, unknown>);

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-xs">
        <thead>
          <tr className="border-b border-slate-200">
            {headers.map((h) => (
              <th key={h} className="text-left py-2 px-2 font-medium text-slate-500 whitespace-nowrap">{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.preview.map((row: any) => {
            const rd = row.rowData as Record<string, unknown>;
            return (
              <tr key={row.id} className="border-b border-slate-100">
                {headers.map((h) => (
                  <td key={h} className="py-1.5 px-2 text-slate-700 whitespace-nowrap max-w-[200px] truncate">
                    {String(rd[h] ?? "—")}
                  </td>
                ))}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
