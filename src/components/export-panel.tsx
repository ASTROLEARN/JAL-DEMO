'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Skeleton } from '@/components/ui/skeleton';
import { Checkbox } from '@/components/ui/checkbox';
import { Download, FileText, FileSpreadsheet, AlertCircle, CheckCircle } from 'lucide-react';
import { toast } from '@/hooks/use-toast';

interface Sample {
  id: string;
  sampleId: string;
  location: string;
  latitude: number;
  longitude: number;
  arsenic: number;
  cadmium: number;
  chromium: number;
  lead: number;
  mercury: number;
  nickel: number;
  copper: number;
  zinc: number;
  hpi: number | null;
  hei: number | null;
  cd: number | null;
  npi: number | null;
  hpiCategory: string | null;
  heiCategory: string | null;
  cdCategory: string | null;
  npiCategory: string | null;
  createdAt: string;
}

interface ExportPanelProps {
  refreshKey: number;
}

export function ExportPanel({ refreshKey }: ExportPanelProps) {
  const [samples, setSamples] = useState<Sample[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedSamples, setSelectedSamples] = useState<string[]>([]);
  const [exporting, setExporting] = useState<string | null>(null);

  const fetchSamples = async () => {
    setLoading(true);
    setError(null);

    try {
      const response = await fetch('/api/results?limit=200');
      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || 'Failed to fetch samples');
      }

      setSamples(result.data);

    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to fetch samples';
      setError(errorMessage);
      toast({
        title: "Error",
        description: errorMessage,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSamples();
  }, [refreshKey]);

  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      setSelectedSamples(samples.map(sample => sample.id));
    } else {
      setSelectedSamples([]);
    }
  };

  const handleSelectSample = (sampleId: string, checked: boolean) => {
    if (checked) {
      setSelectedSamples(prev => [...prev, sampleId]);
    } else {
      setSelectedSamples(prev => prev.filter(id => id !== sampleId));
    }
  };

  const handleExport = async (format: 'csv' | 'pdf') => {
    setExporting(format);
    
    try {
      const response = await fetch('/api/export', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          format,
          sampleIds: selectedSamples.length > 0 ? selectedSamples : undefined
        }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Export failed');
      }

      // Get filename from content-disposition header or create default
      const contentDisposition = response.headers.get('content-disposition');
      let filename = `hmpi_results.${format}`;
      
      if (contentDisposition) {
        const filenameMatch = contentDisposition.match(/filename="?([^"]+)"?/);
        if (filenameMatch) {
          filename = filenameMatch[1];
        }
      }

      // Create blob and download
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);

      toast({
        title: "Export Successful",
        description: `Data exported as ${format.toUpperCase()} file`,
      });

    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Export failed';
      toast({
        title: "Export Failed",
        description: errorMessage,
        variant: "destructive",
      });
    } finally {
      setExporting(null);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <Card>
          <CardHeader>
            <Skeleton className="h-6 w-32" />
          </CardHeader>
          <CardContent>
            <Skeleton className="h-64 w-full" />
          </CardContent>
        </Card>
      </div>
    );
  }

  if (error) {
    return (
      <Alert variant="destructive">
        <AlertCircle className="h-4 w-4" />
        <AlertDescription>{error}</AlertDescription>
      </Alert>
    );
  }

  if (samples.length === 0) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center justify-center py-12">
          <Download className="h-12 w-12 text-muted-foreground mb-4" />
          <h3 className="text-lg font-medium mb-2">No data to export</h3>
          <p className="text-muted-foreground text-center">
            Upload sample data to export results.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Export Data</h2>
          <p className="text-muted-foreground">Download analysis results in various formats</p>
        </div>
        <Button variant="outline" size="sm" onClick={fetchSamples}>
          Refresh
        </Button>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Export Options</CardTitle>
            <CardDescription>
              Choose format and select samples to export
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium">Selected Samples:</span>
                <Badge variant="outline">
                  {selectedSamples.length > 0 ? selectedSamples.length : 'All'} samples
                </Badge>
              </div>
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="select-all"
                  checked={selectedSamples.length === samples.length}
                  onCheckedChange={handleSelectAll}
                />
                <label htmlFor="select-all" className="text-sm">
                  Select all samples
                </label>
              </div>
            </div>

            <div className="space-y-2">
              <h4 className="text-sm font-medium">Export Format:</h4>
              <div className="grid gap-2">
                <Button
                  variant="outline"
                  className="justify-start"
                  onClick={() => handleExport('csv')}
                  disabled={exporting === 'csv'}
                >
                  {exporting === 'csv' ? (
                    <>
                      <div className="animate-spin mr-2 h-4 w-4 border-2 border-current border-t-transparent rounded-full" />
                      Exporting CSV...
                    </>
                  ) : (
                    <>
                      <FileSpreadsheet className="mr-2 h-4 w-4" />
                      Export as CSV
                    </>
                  )}
                </Button>
                <Button
                  variant="outline"
                  className="justify-start"
                  onClick={() => handleExport('pdf')}
                  disabled={exporting === 'pdf'}
                >
                  {exporting === 'pdf' ? (
                    <>
                      <div className="animate-spin mr-2 h-4 w-4 border-2 border-current border-t-transparent rounded-full" />
                      Exporting PDF...
                    </>
                  ) : (
                    <>
                      <FileText className="mr-2 h-4 w-4" />
                      Export as PDF
                    </>
                  )}
                </Button>
              </div>
            </div>

            <div className="text-xs text-muted-foreground space-y-1">
              <p>• CSV: Raw data with all measurements and indices</p>
              <p>• PDF: Formatted report with summary statistics</p>
              <p>• If no samples selected, all data will be exported</p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Sample Selection</CardTitle>
            <CardDescription>
              Choose specific samples to export
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-2 max-h-64 overflow-y-auto">
              {samples.map((sample) => (
                <div key={sample.id} className="flex items-center space-x-2">
                  <Checkbox
                    id={sample.id}
                    checked={selectedSamples.includes(sample.id)}
                    onCheckedChange={(checked) => handleSelectSample(sample.id, checked as boolean)}
                  />
                  <label htmlFor={sample.id} className="text-sm flex-1">
                    <div className="flex items-center justify-between">
                      <span>{sample.sampleId}</span>
                      <Badge 
                        variant="outline" 
                        className={
                          sample.hpiCategory === 'Clean' ? 'border-green-200 text-green-800' :
                          sample.hpiCategory === 'Moderate' ? 'border-yellow-200 text-yellow-800' :
                          sample.hpiCategory === 'High' ? 'border-red-200 text-red-800' :
                          'border-gray-200 text-gray-800'
                        }
                      >
                        {sample.hpiCategory || 'N/A'}
                      </Badge>
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {sample.location} • {sample.latitude.toFixed(4)}, {sample.longitude.toFixed(4)}
                    </div>
                  </label>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Export Summary</CardTitle>
          <CardDescription>
            Overview of data that will be exported
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 md:grid-cols-4">
            <div className="text-center">
              <div className="text-2xl font-bold">{samples.length}</div>
              <div className="text-sm text-muted-foreground">Total Samples</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold">
                {samples.filter(s => s.hpiCategory === 'Clean').length}
              </div>
              <div className="text-sm text-muted-foreground">Clean Samples</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold">
                {samples.filter(s => s.hpiCategory === 'Moderate').length}
              </div>
              <div className="text-sm text-muted-foreground">Moderate Pollution</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold">
                {samples.filter(s => s.hpiCategory === 'High').length}
              </div>
              <div className="text-sm text-muted-foreground">High Pollution</div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}