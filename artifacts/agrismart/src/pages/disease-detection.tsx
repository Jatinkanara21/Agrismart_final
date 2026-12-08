import { useState } from 'react';
import {
  useListDiseaseDetections,
  useCreateDiseaseDetection,
  useListFarms,
  useListCrops,
  getListCropsQueryKey,
  getListDiseaseDetectionsQueryKey,
} from '@workspace/api-client-react';
import { useQueryClient } from '@tanstack/react-query';
import { format } from 'date-fns';
import {
  Upload,
  Leaf,
  ShieldCheck,
  ShieldAlert,
  Image as ImageIcon,
  Activity,
  Camera,
  AlertTriangle,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { Progress } from '@/components/ui/progress';

const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/jpg', 'image/png', 'image/webp']);
const MAX_FILE_BYTES = 5 * 1024 * 1024;

function downscaleImage(file: File, maxSize = 800, quality = 0.8): Promise<string> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(img.width * scale));
      canvas.height = Math.max(1, Math.round(img.height * scale));
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        reject(new Error('Canvas unavailable'));
        return;
      }
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      resolve(canvas.toDataURL('image/jpeg', quality));
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Unreadable image'));
    };
    img.src = url;
  });
}

export default function DiseaseDetection() {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: farms } = useListFarms();
  const { data: history, isLoading: historyLoading } = useListDiseaseDetections();
  const createDetection = useCreateDiseaseDetection();

  const [selectedFarm, setSelectedFarm] = useState<string>('');
  const [selectedCrop, setSelectedCrop] = useState<string>('none');
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [imageBase64, setImageBase64] = useState<string | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [validationError, setValidationError] = useState<string>('');

  const { data: crops } = useListCrops(
    Number(selectedFarm),
    { query: { enabled: !!selectedFarm, queryKey: getListCropsQueryKey(Number(selectedFarm)) } },
  );

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setValidationError('');
    const file = e.target.files?.[0];
    if (!file) return;

    if (!ALLOWED_MIME_TYPES.has(file.type.toLowerCase())) {
      const msg = 'Unsupported file type. Please upload a JPEG, PNG, or WebP leaf photo.';
      setValidationError(msg);
      toast({ title: msg, variant: 'destructive' });
      return;
    }

    if (file.size > MAX_FILE_BYTES) {
      const msg = 'Image too large. Maximum allowed file size is 5 MB.';
      setValidationError(msg);
      toast({ title: msg, variant: 'destructive' });
      return;
    }

    const previewUrl = URL.createObjectURL(file);
    setImagePreview(previewUrl);

    downscaleImage(file)
      .then(setImageBase64)
      .catch(() => {
        const msg = 'Could not decode that image. Try another JPEG, PNG, or WebP file.';
        setValidationError(msg);
        toast({ title: msg, variant: 'destructive' });
        setImagePreview(null);
      });
  };

  const handleAnalyze = () => {
    if (!selectedFarm) {
      toast({ title: 'Please select a farm', variant: 'destructive' });
      return;
    }
    if (!imageBase64) {
      toast({ title: 'Please upload a leaf image', variant: 'destructive' });
      return;
    }

    setAnalyzing(true);
    const cropId = selectedCrop && selectedCrop !== 'none' ? Number(selectedCrop) : undefined;

    createDetection.mutate(
      {
        data: {
          farmId: Number(selectedFarm),
          cropId,
          imageBase64,
        },
      },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListDiseaseDetectionsQueryKey() });
          toast({ title: 'Leaf scan recorded!' });
          setImagePreview(null);
          setImageBase64(null);
          setAnalyzing(false);
        },
        onError: (error) => {
          const reason = (error as { data?: { error?: string } }).data?.error;
          toast({
            title: 'Analysis failed',
            description: reason ?? 'Could not analyze this image.',
            variant: 'destructive',
          });
          setAnalyzing(false);
        },
      },
    );
  };

  const getScoreColor = (score: number) => {
    if (score >= 0.8) return 'bg-green-500';
    if (score >= 0.5) return 'bg-amber-500';
    return 'bg-red-500';
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-foreground flex items-center gap-2">
          <Leaf className="h-8 w-8 text-primary" />
          Plant Disease Screening
        </h1>
        <p className="text-muted-foreground mt-1">
          Upload a close-up leaf photo (JPEG, PNG, or WebP up to 5 MB). When an external vision inference endpoint is configured on the server, AgriSmart uses it; otherwise it performs a local colour-pattern screening heuristic (clearly labeled — never claimed as a trained AI model).
        </p>
      </div>

      <div className="flex items-start gap-3 rounded-lg border border-amber-300/70 bg-amber-50/70 p-3 text-xs text-amber-950">
        <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-amber-700" />
        <span>
          <strong>Honest Screening Notice:</strong> Colour-pattern screening is an early visual aid only, not a trained neural pathology model or laboratory diagnosis. Confirm suspected disease with your local Krishi Vigyan Kendra (KVK) before applying fungicides or pesticides.
        </span>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-1 h-fit">
          <CardHeader>
            <CardTitle>New Leaf Scan</CardTitle>
            <CardDescription>Select your farm and upload or capture a clear photo of a single leaf.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label>Farm *</Label>
              <Select
                value={selectedFarm}
                onValueChange={(v) => {
                  setSelectedFarm(v);
                  setSelectedCrop('none');
                }}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select farm" />
                </SelectTrigger>
                <SelectContent>
                  {farms?.map((farm) => (
                    <SelectItem key={farm.id} value={farm.id.toString()}>{farm.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {selectedFarm && crops && crops.length > 0 && (
              <div className="space-y-2 animate-in fade-in">
                <Label>Crop (Optional)</Label>
                <Select value={selectedCrop} onValueChange={setSelectedCrop}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select crop" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">Unknown / Not Listed</SelectItem>
                    {crops.map((crop) => (
                      <SelectItem key={crop.id} value={crop.id.toString()}>{crop.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            <div className="space-y-2 pt-2">
              <Label>Leaf Image *</Label>
              <div className="mt-2 flex justify-center rounded-lg border border-dashed border-border px-6 py-8 hover:bg-muted/50 transition-colors">
                <div className="text-center">
                  {imagePreview ? (
                    <div className="relative">
                      <img src={imagePreview} alt="Preview" className="mx-auto h-40 object-cover rounded-md shadow-sm" />
                      <button
                        type="button"
                        aria-label="Remove selected image"
                        onClick={() => {
                          setImagePreview(null);
                          setImageBase64(null);
                          setValidationError('');
                        }}
                        className="absolute -top-2 -right-2 bg-destructive text-white rounded-full p-1 shadow-sm"
                      >
                        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
                      </button>
                    </div>
                  ) : (
                    <>
                      <ImageIcon className="mx-auto h-12 w-12 text-muted-foreground/50" aria-hidden="true" />
                      <div className="mt-4 flex flex-wrap gap-3 text-sm leading-6 text-muted-foreground justify-center">
                        <label
                          htmlFor="file-upload"
                          className="cursor-pointer rounded-md bg-primary/10 px-3 py-1.5 font-semibold text-primary hover:bg-primary/20"
                        >
                          <span>Upload Photo</span>
                          <input
                            id="file-upload"
                            name="file-upload"
                            type="file"
                            accept="image/jpeg,image/png,image/webp"
                            className="sr-only"
                            onChange={handleImageChange}
                          />
                        </label>
                        <label
                          htmlFor="camera-capture"
                          className="cursor-pointer inline-flex items-center gap-1 rounded-md border px-3 py-1.5 font-medium text-foreground hover:bg-muted"
                        >
                          <Camera className="h-4 w-4" />
                          <span>Camera</span>
                          <input
                            id="camera-capture"
                            type="file"
                            accept="image/jpeg,image/png,image/webp"
                            capture="environment"
                            className="sr-only"
                            onChange={handleImageChange}
                          />
                        </label>
                      </div>
                      <p className="text-xs leading-5 text-muted-foreground mt-2">JPEG, PNG, or WebP up to 5 MB</p>
                    </>
                  )}
                </div>
              </div>
              {validationError && (
                <p className="text-xs text-destructive" role="alert">{validationError}</p>
              )}
            </div>

            <Button
              className="w-full mt-4"
              size="lg"
              disabled={!selectedFarm || !imageBase64 || analyzing}
              onClick={handleAnalyze}
            >
              {analyzing ? (
                <><Activity className="h-5 w-5 mr-2 animate-pulse" /> Screening Leaf...</>
              ) : (
                <><Upload className="h-5 w-5 mr-2" /> Run Leaf Screening</>
              )}
            </Button>
          </CardContent>
        </Card>

        <div className="lg:col-span-2 space-y-4">
          <h3 className="text-lg font-bold">Scan History</h3>

          {historyLoading ? (
            <div className="space-y-4">
              {[1, 2, 3].map((i) => <Skeleton key={i} className="h-48 w-full" />)}
            </div>
          ) : !history?.length ? (
            <Card className="border-dashed bg-muted/30">
              <CardContent className="flex flex-col items-center justify-center py-16 text-center">
                <ShieldCheck className="h-12 w-12 text-muted-foreground/30 mb-4" />
                <h3 className="text-lg font-bold text-foreground">No scans yet</h3>
                <p className="text-muted-foreground">Upload your first leaf image to get started.</p>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-4">
              {history.map((detection) => {
                const sourceTag = (detection as { analysisSource?: string }).analysisSource;
                const isExternalModel = sourceTag === 'external_model';
                return (
                  <Card key={detection.id} className={`overflow-hidden transition-all ${detection.isHealthy ? 'border-green-200' : 'border-red-200'}`}>
                    <div className="flex flex-col sm:flex-row">
                      <div className="w-full sm:w-48 h-48 bg-black/5 shrink-0 border-r">
                        {detection.imageUrl ? (
                          <img src={detection.imageUrl} alt="Scanned leaf" className="w-full h-full object-cover" />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center text-xs text-muted-foreground">
                            Thumbnail pruned
                          </div>
                        )}
                      </div>
                      <div className="flex-1 p-5">
                        <div className="flex flex-wrap justify-between items-start gap-2 mb-2">
                          <div className="flex items-center gap-2">
                            {detection.isHealthy ? (
                              <ShieldCheck className="h-5 w-5 text-green-600" />
                            ) : (
                              <ShieldAlert className="h-5 w-5 text-red-600" />
                            )}
                            <h4 className="text-xl font-bold text-foreground">{detection.diseaseName}</h4>
                          </div>
                          <div className="flex flex-wrap gap-1.5">
                            <Badge variant={isExternalModel ? 'default' : 'outline'} className={!isExternalModel ? 'border-amber-400 bg-amber-50 text-amber-900' : ''}>
                              {isExternalModel ? 'External Vision Model' : 'Colour Heuristic (Demo/Local)'}
                            </Badge>
                            <Badge variant="outline" className="text-muted-foreground">
                              {format(new Date(detection.createdAt), 'MMM d, yyyy')}
                            </Badge>
                          </div>
                        </div>

                        <div className="mb-4">
                          <div className="flex justify-between text-xs mb-1">
                            <span className="text-muted-foreground font-medium">
                              {isExternalModel
                                ? 'Model prediction score'
                                : 'Colour-pattern score (not an AI diagnostic probability)'}
                            </span>
                            <span className="font-bold">{Math.round(detection.confidence * 100)}%</span>
                          </div>
                          <Progress
                            value={detection.confidence * 100}
                            className="h-1.5"
                            indicatorClassName={getScoreColor(detection.confidence)}
                          />
                        </div>

                        {!detection.isHealthy && (
                          <div className="space-y-3 mt-4 text-sm">
                            <div>
                              <span className="font-semibold text-foreground">Observed Indicators: </span>
                              <span className="text-muted-foreground">{detection.symptoms}</span>
                            </div>
                            <div className="p-3 bg-amber-50 dark:bg-amber-950/30 rounded-md border border-amber-100 dark:border-amber-900/50">
                              <span className="font-semibold text-amber-900 dark:text-amber-400 block mb-1">
                                Recommended Precautions — verify with KVK/agronomist before treatment:
                              </span>
                              <span className="text-amber-800 dark:text-amber-300/80">{detection.treatment}</span>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
