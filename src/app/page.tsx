'use client';

import { useState, useCallback } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { CSVUploadForm } from '@/components/csv-upload-form';
import { ManualEntryForm } from '@/components/manual-entry-form';
import { ResultsDashboard } from '@/components/results-dashboard';
import { EnhancedMapView } from '@/components/enhanced-map-view';
import { DataVisualization } from '@/components/data-visualization';
import { ExportPanel } from '@/components/export-panel';
import { ImprovedFloatingChatBot } from '@/components/improved-floating-chatbot';
import { toast } from '@/hooks/use-toast';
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
import { FlaskConical, Database, Trash2, BookOpen } from 'lucide-react';
import Link from 'next/link';

export default function Home() {
  const [activeTab, setActiveTab] = useState('upload');
  const [refreshKey, setRefreshKey] = useState(0);
  const [generating, setGenerating] = useState(false);

  const handleDataUpdate = useCallback(() => {
    setRefreshKey(prev => prev + 1);
    toast({
      title: "Success",
      description: "Data processed successfully!",
    });
    setActiveTab('dashboard');
  }, []);

  const handleRefresh = useCallback(() => {
    setRefreshKey(prev => prev + 1);
  }, []);

  const clearAllData = async () => {
    try {
      const response = await fetch('/api/clear-all', {
        method: 'DELETE',
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || 'Failed to clear data');
      }

      toast({
        title: "All Data Cleared",
        description: result.message,
      });

      handleRefresh();

    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : 'Failed to clear data',
        variant: "destructive",
      });
    }
  };

  const generateSampleData = async () => {
    setGenerating(true);
    try {
      const response = await fetch('/api/generate-sample', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ count: 10 }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || 'Failed to generate sample data');
      }

      toast({
        title: "Sample Data Generated",
        description: result.message,
      });

      handleDataUpdate();

    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : 'Failed to generate sample data',
        variant: "destructive",
      });
    } finally {
      setGenerating(false);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto p-4 py-8">
        <div className="mb-8 text-center">
          <div className="flex justify-between items-center mb-4">
            <div></div>
            <Link href="/standards">
              <Button variant="outline" className="flex items-center gap-2">
                <BookOpen className="h-4 w-4" />
                View Standards
              </Button>
            </Link>
          </div>
          <h1 className="text-4xl font-bold tracking-tight mb-2">
            Heavy Metal Pollution Index Calculator
          </h1>
          <p className="text-lg text-muted-foreground max-w-3xl mx-auto">
            Analyze groundwater quality by calculating Heavy Metal Pollution Indices (HPI, HEI, CD, NPI) 
            for comprehensive environmental assessment.
          </p>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-5">
            <TabsTrigger value="upload">Data Input</TabsTrigger>
            <TabsTrigger value="dashboard">Dashboard</TabsTrigger>
            <TabsTrigger value="map">Map View</TabsTrigger>
            <TabsTrigger value="visualization">Charts</TabsTrigger>
            <TabsTrigger value="export">Export</TabsTrigger>
          </TabsList>

          <TabsContent value="upload" className="space-y-6">
            <Card className="border-blue-200 bg-blue-50/50">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <FlaskConical className="h-5 w-5" />
                  Quick Start - Generate Sample Data
                </CardTitle>
                <CardDescription>
                  Generate sample groundwater data to test the application functionality
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex gap-2 flex-wrap">
                  <Button 
                    onClick={generateSampleData} 
                    disabled={generating}
                    className="flex-1 sm:flex-none"
                  >
                    {generating ? (
                      <>
                        <div className="animate-spin mr-2 h-4 w-4 border-2 border-current border-t-transparent rounded-full" />
                        Generating...
                      </>
                    ) : (
                      <>
                        <Database className="mr-2 h-4 w-4" />
                        Generate 10 Sample Records
                      </>
                    )}
                  </Button>
                  
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button variant="destructive" className="flex-1 sm:flex-none">
                        <Trash2 className="mr-2 h-4 w-4" />
                        Clear All Data
                      </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>Clear All Data?</AlertDialogTitle>
                        <AlertDialogDescription>
                          This will permanently delete all samples and analysis results from the database. This action cannot be undone.
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction onClick={clearAllData} className="bg-red-600 hover:bg-red-700">
                          Clear All Data
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                </div>
              </CardContent>
            </Card>

            <div className="grid gap-6 md:grid-cols-2">
              <Card>
                <CardHeader>
                  <CardTitle>CSV File Upload</CardTitle>
                  <CardDescription>
                    Upload a CSV file with groundwater sample data. 
                    Required columns: SampleID, Lat, Lng, As, Cd, Cr, Pb, Hg, Ni, Cu, Zn
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <CSVUploadForm onSuccess={handleDataUpdate} />
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Manual Data Entry</CardTitle>
                  <CardDescription>
                    Enter sample data manually for individual analysis.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <ManualEntryForm onSuccess={handleDataUpdate} />
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="dashboard">
            <ResultsDashboard refreshKey={refreshKey} onRefresh={handleRefresh} setActiveTab={setActiveTab} />
          </TabsContent>

          <TabsContent value="map">
            <EnhancedMapView refreshKey={refreshKey} />
          </TabsContent>

          <TabsContent value="visualization">
            <DataVisualization refreshKey={refreshKey} />
          </TabsContent>

          <TabsContent value="export">
            <ExportPanel refreshKey={refreshKey} />
          </TabsContent>
        </Tabs>
      </div>

      {/* AI Chatbot */}
      <ImprovedFloatingChatBot />
    </div>
  );
}