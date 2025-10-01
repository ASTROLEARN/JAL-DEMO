'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Skeleton } from '@/components/ui/skeleton';
import { ScrollArea } from '@/components/ui/scroll-area';
import { 
  Droplets, 
  AlertTriangle, 
  CheckCircle, 
  TrendingUp,
  TrendingDown,
  Minus,
  RefreshCw,
  Trash2,
  AlertCircle
} from 'lucide-react';
import { toast } from '@/hooks/use-toast';
import { Recommendations } from '@/components/recommendations';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';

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

interface ResultsDashboardProps {
  refreshKey: number;
  onRefresh: () => void;
  setActiveTab?: (tab: string) => void;
}

export function ResultsDashboard({ refreshKey, onRefresh, setActiveTab }: ResultsDashboardProps) {
  const [samples, setSamples] = useState<Sample[]>([]);
  const [statistics, setStatistics] = useState<any>(null);
  const [qualityDistribution, setQualityDistribution] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);

  const deleteSample = async (sampleId: string, sampleName: string) => {
    setDeleting(sampleId);
    
    try {
      const response = await fetch(`/api/delete?sampleId=${sampleId}`, {
        method: 'DELETE',
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || 'Failed to delete sample');
      }

      toast({
        title: "Sample Deleted",
        description: `Sample ${sampleName} has been deleted successfully.`,
      });

      // Refresh the data
      fetchResults();
      onRefresh();

    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to delete sample';
      toast({
        title: "Delete Failed",
        description: errorMessage,
        variant: "destructive",
      });
    } finally {
      setDeleting(null);
    }
  };

  const deleteAllSamples = async () => {
    try {
      const response = await fetch('/api/clear-all', {
        method: 'DELETE',
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || 'Failed to delete all samples');
      }

      toast({
        title: "All Samples Deleted",
        description: result.message,
      });

      // Refresh the data
      fetchResults();
      onRefresh();

    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to delete all samples';
      toast({
        title: "Delete Failed",
        description: errorMessage,
        variant: "destructive",
      });
    }
  };

  const fetchResults = async () => {
    setLoading(true);
    setError(null);

    try {
      const response = await fetch('/api/results?limit=100');
      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || 'Failed to fetch results');
      }

      setSamples(result.data);
      setStatistics(result.statistics);
      setQualityDistribution(result.qualityDistribution);

    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to fetch results';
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
    fetchResults();
  }, [refreshKey]);

  const getQualityColor = (category: string | null) => {
    switch (category) {
      case 'Clean':
      case 'Low':
        return 'bg-green-100 text-green-800 border-green-200';
      case 'Moderate':
      case 'Medium':
      case 'Slight':
        return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'High':
      case 'Severe':
        return 'bg-red-100 text-red-800 border-red-200';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const getQualityIcon = (category: string | null) => {
    switch (category) {
      case 'Clean':
      case 'Low':
        return <CheckCircle className="h-4 w-4 text-green-600" />;
      case 'Moderate':
      case 'Medium':
      case 'Slight':
        return <AlertTriangle className="h-4 w-4 text-yellow-600" />;
      case 'High':
      case 'Severe':
        return <AlertTriangle className="h-4 w-4 text-red-600" />;
      default:
        return <Minus className="h-4 w-4 text-gray-600" />;
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {[...Array(4)].map((_, i) => (
            <Card key={i}>
              <CardHeader className="pb-2">
                <Skeleton className="h-4 w-20" />
              </CardHeader>
              <CardContent>
                <Skeleton className="h-8 w-16 mb-2" />
                <Skeleton className="h-4 w-24" />
              </CardContent>
            </Card>
          ))}
        </div>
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
        <AlertTriangle className="h-4 w-4" />
        <AlertDescription>{error}</AlertDescription>
      </Alert>
    );
  }

  if (samples.length === 0) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center justify-center py-12">
          <Droplets className="h-12 w-12 text-muted-foreground mb-4" />
          <h3 className="text-lg font-medium mb-2">No samples found</h3>
          <p className="text-muted-foreground text-center mb-4">
            Upload a CSV file or enter sample data manually to see results here.
          </p>
          <Button onClick={() => {
            setActiveTab?.('upload');
            onRefresh();
          }}>
            <RefreshCw className="mr-2 h-4 w-4" />
            Go to Data Input
          </Button>
          <Button variant="outline" onClick={() => {
            setActiveTab?.('map');
          }} className="ml-2">
            <Droplets className="mr-2 h-4 w-4" />
            View Map
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Quick Navigation */}
      <Card className="border-blue-200 bg-blue-50/50">
        <CardHeader className="pb-3">
          <CardTitle className="text-lg flex items-center gap-2">
            <Droplets className="h-5 w-5 text-blue-600" />
            Quick Navigation
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-2">
            <Button 
              variant="outline" 
              size="sm"
              onClick={() => setActiveTab?.('upload')}
              className="flex items-center gap-2"
            >
              <RefreshCw className="h-4 w-4" />
              Add Data
            </Button>
            <Button 
              variant="outline" 
              size="sm"
              onClick={() => setActiveTab?.('map')}
              className="flex items-center gap-2"
            >
              <Droplets className="h-4 w-4" />
              Map View
            </Button>
            <Button 
              variant="outline" 
              size="sm"
              onClick={() => setActiveTab?.('visualization')}
              className="flex items-center gap-2"
            >
              <TrendingUp className="h-4 w-4" />
              Charts
            </Button>
            <Button 
              variant="outline" 
              size="sm"
              onClick={() => setActiveTab?.('export')}
              className="flex items-center gap-2"
            >
              <AlertCircle className="h-4 w-4" />
              Export
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Summary Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Samples</CardTitle>
            <Droplets className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{samples.length}</div>
            <p className="text-xs text-muted-foreground">
              Groundwater samples analyzed
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Average HPI</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {statistics?.averages?.hpi?.toFixed(2) || 'N/A'}
            </div>
            <p className="text-xs text-muted-foreground">
              Heavy Metal Pollution Index
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Average HEI</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {statistics?.averages?.hei?.toFixed(2) || 'N/A'}
            </div>
            <p className="text-xs text-muted-foreground">
              Heavy Metal Evaluation Index
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Average NPI</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {statistics?.averages?.npi?.toFixed(2) || 'N/A'}
            </div>
            <p className="text-xs text-muted-foreground">
              Nemerow Pollution Index
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Quality Distribution */}
      {qualityDistribution.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Quality Distribution</CardTitle>
            <CardDescription>
              Distribution of samples based on HPI categories
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-2">
              {qualityDistribution.map((item) => (
                <Badge
                  key={item.category}
                  variant="outline"
                  className={getQualityColor(item.category)}
                >
                  {item.category}: {item.count}
                </Badge>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Recommendations - Only show if there's contamination */}
      <Recommendations samples={samples} />

      {/* Detailed Results Table */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Sample Results</CardTitle>
              <CardDescription>
                Detailed analysis results for all groundwater samples
              </CardDescription>
            </div>
            <div className="flex items-center gap-2">
              {samples.length > 0 && (
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button variant="destructive" size="sm">
                      <Trash2 className="mr-2 h-4 w-4" />
                      Delete All
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Delete All Samples?</AlertDialogTitle>
                      <AlertDialogDescription>
                        This will permanently delete all {samples.length} samples and their analysis results. This action cannot be undone.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Cancel</AlertDialogCancel>
                      <AlertDialogAction onClick={deleteAllSamples} className="bg-red-600 hover:bg-red-700">
                        Delete All
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              )}
              <Button variant="outline" size="sm" onClick={fetchResults}>
                <RefreshCw className="mr-2 h-4 w-4" />
                Refresh
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <ScrollArea className="h-96">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Sample ID</TableHead>
                  <TableHead>Location</TableHead>
                  <TableHead>Coordinates</TableHead>
                  <TableHead>HPI</TableHead>
                  <TableHead>HEI</TableHead>
                  <TableHead>CD</TableHead>
                  <TableHead>NPI</TableHead>
                  <TableHead>Quality</TableHead>
                  <TableHead className="w-20">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {samples.map((sample) => (
                  <TableRow key={sample.id}>
                    <TableCell className="font-medium">{sample.sampleId}</TableCell>
                    <TableCell>{sample.location}</TableCell>
                    <TableCell className="text-sm">
                      {sample.latitude.toFixed(4)}, {sample.longitude.toFixed(4)}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <span>{sample.hpi?.toFixed(2) || 'N/A'}</span>
                        {getQualityIcon(sample.hpiCategory)}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <span>{sample.hei?.toFixed(2) || 'N/A'}</span>
                        {getQualityIcon(sample.heiCategory)}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <span>{sample.cd?.toFixed(2) || 'N/A'}</span>
                        {getQualityIcon(sample.cdCategory)}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <span>{sample.npi?.toFixed(2) || 'N/A'}</span>
                        {getQualityIcon(sample.npiCategory)}
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant="outline"
                        className={getQualityColor(sample.hpiCategory)}
                      >
                        {sample.hpiCategory || 'N/A'}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <Button 
                            variant="ghost" 
                            size="sm"
                            className="text-red-600 hover:text-red-700 hover:bg-red-50"
                            disabled={deleting === sample.id}
                          >
                            {deleting === sample.id ? (
                              <div className="animate-spin h-4 w-4 border-2 border-current border-t-transparent rounded-full" />
                            ) : (
                              <Trash2 className="h-4 w-4" />
                            )}
                          </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                          <AlertDialogHeader>
                            <AlertDialogTitle>Delete Sample?</AlertDialogTitle>
                            <AlertDialogDescription>
                              Are you sure you want to delete sample "{sample.sampleId}" from {sample.location}? This action cannot be undone.
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>Cancel</AlertDialogCancel>
                            <AlertDialogAction 
                              onClick={() => deleteSample(sample.id, sample.sampleId)}
                              className="bg-red-600 hover:bg-red-700"
                            >
                              Delete
                            </AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </ScrollArea>
        </CardContent>
      </Card>
    </div>
  );
}