'use client';

import { useState, useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Upload, FileText, AlertCircle, CheckCircle } from 'lucide-react';
import { toast } from '@/hooks/use-toast';

interface CSVUploadFormProps {
  onSuccess: () => void;
}

export function CSVUploadForm({ onSuccess }: CSVUploadFormProps) {
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadResult, setUploadResult] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);

  const onDrop = useCallback(async (acceptedFiles: File[]) => {
    const file = acceptedFiles[0];
    if (!file) return;

    if (!file.name.endsWith('.csv')) {
      setError('Please upload a CSV file');
      return;
    }

    setUploading(true);
    setError(null);
    setUploadResult(null);
    setUploadProgress(0);

    try {
      const formData = new FormData();
      formData.append('file', file);

      // Simulate progress
      const progressInterval = setInterval(() => {
        setUploadProgress(prev => Math.min(prev + 10, 90));
      }, 200);

      const response = await fetch('/api/upload-csv', {
        method: 'POST',
        body: formData,
      });

      clearInterval(progressInterval);
      setUploadProgress(100);

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || 'Upload failed');
      }

      setUploadResult(result);
      
      toast({
        title: "Upload Successful",
        description: `Processed ${result.successCount} samples successfully`,
      });

      if (result.successCount > 0) {
        onSuccess();
      }

    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Upload failed';
      setError(errorMessage);
      toast({
        title: "Upload Failed",
        description: errorMessage,
        variant: "destructive",
      });
    } finally {
      setUploading(false);
      setTimeout(() => setUploadProgress(0), 1000);
    }
  }, [onSuccess]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'text/csv': ['.csv'],
    },
    multiple: false,
    disabled: uploading,
  });

  return (
    <div className="space-y-4">
      <Card
        {...getRootProps()}
        className={`border-2 border-dashed transition-colors cursor-pointer ${
          isDragActive
            ? 'border-primary bg-primary/5'
            : 'border-muted-foreground/25 hover:border-primary/50'
        } ${uploading ? 'pointer-events-none opacity-50' : ''}`}
      >
        <CardContent className="flex flex-col items-center justify-center p-8 text-center">
          <input {...getInputProps()} />
          
          {uploading ? (
            <div className="space-y-4 w-full">
              <div className="animate-spin">
                <Upload className="h-12 w-12 text-primary mx-auto" />
              </div>
              <p className="text-sm text-muted-foreground">Processing CSV file...</p>
              <Progress value={uploadProgress} className="w-full" />
            </div>
          ) : (
            <div className="space-y-4">
              <FileText className="h-12 w-12 text-muted-foreground mx-auto" />
              <div>
                <p className="text-lg font-medium">
                  {isDragActive ? 'Drop CSV file here' : 'Drag & drop CSV file here'}
                </p>
                <p className="text-sm text-muted-foreground mt-1">
                  or click to select file
                </p>
              </div>
              <Button variant="outline" disabled={uploading}>
                Select CSV File
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      {error && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {uploadResult && (
        <Alert>
          <CheckCircle className="h-4 w-4" />
          <AlertDescription>
            <div className="space-y-1">
              <p className="font-medium">{uploadResult.message}</p>
              <p className="text-sm">
                Total processed: {uploadResult.totalProcessed} | 
                Successful: {uploadResult.successCount} | 
                Errors: {uploadResult.errorCount}
              </p>
              {uploadResult.errors && uploadResult.errors.length > 0 && (
                <details className="text-sm">
                  <summary className="cursor-pointer">View errors</summary>
                  <ul className="mt-2 space-y-1 text-xs">
                    {uploadResult.errors.slice(0, 5).map((error: string, index: number) => (
                      <li key={index} className="text-red-600">• {error}</li>
                    ))}
                    {uploadResult.errors.length > 5 && (
                      <li className="text-muted-foreground">
                        ... and {uploadResult.errors.length - 5} more errors
                      </li>
                    )}
                  </ul>
                </details>
              )}
            </div>
          </AlertDescription>
        </Alert>
      )}

      <div className="text-xs text-muted-foreground">
        <p className="font-medium mb-2">Expected CSV format:</p>
        <code className="bg-muted p-2 rounded block">
          SampleID,Lat,Lng,As,Cd,Cr,Pb,Hg,Ni,Cu,Zn<br/>
          LOC001,40.7128,-74.0060,0.005,0.001,0.02,0.008,0.0005,0.03,0.5,1.2
        </code>
      </div>
    </div>
  );
}