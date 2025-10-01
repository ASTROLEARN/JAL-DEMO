'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Skeleton } from '@/components/ui/skeleton';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, PieChart, Pie, Cell, ResponsiveContainer, LineChart, Line } from 'recharts';
import { BarChart3, PieChart as PieChartIcon, TrendingUp, RefreshCw, Download, MapPin, Database, LineChart as LineChartIcon } from 'lucide-react';
import { toast } from '@/hooks/use-toast';
import html2canvas from 'html2canvas';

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

interface DataVisualizationProps {
  refreshKey: number;
}

const COLORS = {
  green: '#22c55e',
  yellow: '#eab308',
  red: '#ef4444',
  blue: '#3b82f6',
  orange: '#f97316',
  purple: '#a855f7',
  pink: '#ec4899',
  cyan: '#06b6d4'
};

export function DataVisualization({ refreshKey }: DataVisualizationProps) {
  const [samples, setSamples] = useState<Sample[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedChart, setSelectedChart] = useState<string>('concentrations');
  
  // Individual location trend state
  const [selectedLocation, setSelectedLocation] = useState<string>('');
  const [locationTrendData, setLocationTrendData] = useState<Sample[]>([]);
  const [trendLoading, setTrendLoading] = useState(false);
  const [chartType, setChartType] = useState<'line' | 'bar'>('line');
  const [selectedMetals, setSelectedMetals] = useState<string[]>(['arsenic', 'lead', 'cadmium', 'chromium']);
  const [selectedIndices, setSelectedIndices] = useState<string[]>(['hpi', 'hei', 'cd', 'npi']);
  const [generating, setGenerating] = useState(false);
  const [exportingPdf, setExportingPdf] = useState(false);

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

  // Prepare data for metal concentrations bar chart
  const getConcentrationData = () => {
    if (samples.length === 0) return [];

    const metals = ['As', 'Cd', 'Cr', 'Pb', 'Hg', 'Ni', 'Cu', 'Zn'];
    const metalNames = {
      'As': 'Arsenic',
      'Cd': 'Cadmium',
      'Cr': 'Chromium',
      'Pb': 'Lead',
      'Hg': 'Mercury',
      'Ni': 'Nickel',
      'Cu': 'Copper',
      'Zn': 'Zinc'
    };

    return metals.map(metal => {
      const values = samples.map(sample => {
        switch (metal) {
          case 'As': return sample.arsenic;
          case 'Cd': return sample.cadmium;
          case 'Cr': return sample.chromium;
          case 'Pb': return sample.lead;
          case 'Hg': return sample.mercury;
          case 'Ni': return sample.nickel;
          case 'Cu': return sample.copper;
          case 'Zn': return sample.zinc;
          default: return 0;
        }
      });

      const avg = values.reduce((sum, val) => sum + val, 0) / values.length;
      const max = Math.max(...values);
      const min = Math.min(...values);

      return {
        name: metalNames[metal as keyof typeof metalNames],
        average: parseFloat(avg.toFixed(4)),
        maximum: parseFloat(max.toFixed(4)),
        minimum: parseFloat(min.toFixed(4))
      };
    });
  };

  // Prepare data for pollution indices comparison
  const getIndicesData = () => {
    if (samples.length === 0) return [];

    return samples.slice(0, 20).map(sample => ({
      name: sample.sampleId,
      HPI: sample.hpi || 0,
      HEI: sample.hei || 0,
      CD: sample.cd || 0,
      NPI: sample.npi || 0
    }));
  };

  // Prepare data for quality distribution pie charts
  const getQualityDistribution = (index: string) => {
    if (samples.length === 0) return [];

    const distribution: Record<string, number> = {};
    
    samples.forEach(sample => {
      let category = '';
      switch (index) {
        case 'hpi':
          category = sample.hpiCategory || 'Unknown';
          break;
        case 'hei':
          category = sample.heiCategory || 'Unknown';
          break;
        case 'cd':
          category = sample.cdCategory || 'Unknown';
          break;
        case 'npi':
          category = sample.npiCategory || 'Unknown';
          break;
      }
      distribution[category] = (distribution[category] || 0) + 1;
    });

    return Object.entries(distribution).map(([name, value]) => ({
      name,
      value,
      color: name.includes('Clean') || name.includes('Low') ? COLORS.green :
             name.includes('Moderate') || name.includes('Medium') || name.includes('Slight') ? COLORS.yellow :
             name.includes('High') || name.includes('Severe') ? COLORS.red : COLORS.blue
    }));
  };

  // Prepare data for temporal trends
  const getTemporalData = () => {
    if (samples.length === 0) return [];

    const sortedSamples = [...samples].sort((a, b) => 
      new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
    );

    return sortedSamples.map((sample, index) => ({
      index: index + 1,
      HPI: sample.hpi || 0,
      HEI: sample.hei || 0,
      CD: sample.cd || 0,
      NPI: sample.npi || 0,
      date: new Date(sample.createdAt).toLocaleDateString()
    }));
  };

  // Individual location trend functions
  const getUniqueLocations = () => {
    const locationMap = new Map<string, { count: number; location: string; samples: Sample[] }>();
    
    samples.forEach(sample => {
      const key = sample.location;
      if (!locationMap.has(key)) {
        locationMap.set(key, {
          count: 0,
          location: sample.location,
          samples: []
        });
      }
      const locationData = locationMap.get(key)!;
      locationData.count++;
      locationData.samples.push(sample);
    });
    
    return Array.from(locationMap.values()).sort((a, b) => a.location.localeCompare(b.location));
  };

  const fetchLocationTrendData = async (locationName: string) => {
    setTrendLoading(true);
    try {
      // Fetch all samples for this location by name only
      const response = await fetch(`/api/results?location=${encodeURIComponent(locationName)}&limit=100`);
      const result = await response.json();
      
      if (!response.ok) {
        throw new Error(result.error || 'Failed to fetch location data');
      }
      
      // Sort by date
      const sortedData = result.data.sort((a: Sample, b: Sample) => 
        new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
      );
      
      setLocationTrendData(sortedData);
      
      toast({
        title: "Location Data Loaded",
        description: `Found ${sortedData.length} samples for ${locationName}`,
      });
    } catch (error) {
      console.error('Error fetching location trend data:', error);
      toast({
        title: "Error",
        description: "Failed to fetch location trend data",
        variant: "destructive"
      });
    } finally {
      setTrendLoading(false);
    }
  };

  const handleLocationChange = (locationName: string) => {
    setSelectedLocation(locationName);
    if (locationName) {
      fetchLocationTrendData(locationName);
    } else {
      setLocationTrendData([]);
    }
  };

  const getTrendChartData = () => {
    if (locationTrendData.length === 0) return [];
    
    return locationTrendData.map(sample => ({
      date: new Date(sample.createdAt).toLocaleDateString(),
      fullDate: sample.createdAt,
      arsenic: sample.arsenic,
      cadmium: sample.cadmium,
      chromium: sample.chromium,
      lead: sample.lead,
      mercury: sample.mercury,
      nickel: sample.nickel,
      copper: sample.copper,
      zinc: sample.zinc,
      hpi: sample.hpi,
      hei: sample.hei,
      cd: sample.cd,
      npi: sample.npi
    }));
  };

  const generateSampleTrendData = async () => {
    setGenerating(true);
    try {
      const response = await fetch('/api/generate-trend-data', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ locationsPerTrend: 3, dataPointsPerLocation: 6 })
      });
      const result = await response.json();
      if (response.ok) {
        toast({
          title: "Trend Data Generated",
          description: result.message,
        });
        fetchSamples(); // Refresh the data
      } else {
        throw new Error(result.error);
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to generate trend data",
        variant: "destructive"
      });
    } finally {
      setGenerating(false);
    }
  };

  const exportToPdf = async () => {
    if (!selectedLocation || locationTrendData.length === 0) {
      toast({
        title: "Error",
        description: "Please select a location first",
        variant: "destructive"
      });
      return;
    }

    setExportingPdf(true);
    toast({
      title: "Generating PDF",
      description: "Capturing charts and generating professional report...",
    });
    try {
      // Capture charts as images with improved quality
      let chartImages: { metalChart?: string; indexChart?: string } = {};
      
      try {
        // Find the metal chart container
        const metalChartElement = document.getElementById('metal-concentration-chart');
        if (metalChartElement) {
          // Temporarily make the chart larger for better capture quality
          const originalWidth = metalChartElement.style.width;
          const originalHeight = metalChartElement.style.height;
          
          metalChartElement.style.width = '1200px';
          metalChartElement.style.height = '600px';
          
          // Wait for re-render
          await new Promise(resolve => setTimeout(resolve, 300));
          
          const metalCanvas = await html2canvas(metalChartElement, {
            backgroundColor: '#ffffff',
            scale: 3, // Higher scale for better quality
            logging: false,
            useCORS: true,
            allowTaint: true,
            width: 1200,
            height: 600
          });
          
          // Restore original size
          metalChartElement.style.width = originalWidth;
          metalChartElement.style.height = originalHeight;
          
          chartImages.metalChart = metalCanvas.toDataURL('image/png', 1.0);
        }

        // Find the index chart container
        const indexChartElement = document.getElementById('pollution-index-chart');
        if (indexChartElement) {
          // Temporarily make the chart larger for better capture quality
          const originalWidth = indexChartElement.style.width;
          const originalHeight = indexChartElement.style.height;
          
          indexChartElement.style.width = '1200px';
          indexChartElement.style.height = '600px';
          
          // Wait for re-render
          await new Promise(resolve => setTimeout(resolve, 300));
          
          const indexCanvas = await html2canvas(indexChartElement, {
            backgroundColor: '#ffffff',
            scale: 3, // Higher scale for better quality
            logging: false,
            useCORS: true,
            allowTaint: true,
            width: 1200,
            height: 600
          });
          
          // Restore original size
          indexChartElement.style.width = originalWidth;
          indexChartElement.style.height = originalHeight;
          
          chartImages.indexChart = indexCanvas.toDataURL('image/png', 1.0);
        }
      } catch (chartError) {
        console.warn('Failed to capture charts:', chartError);
        // Continue without charts - PDF will still be generated
      }

      const response = await fetch('/api/export/location-pdf', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          location: selectedLocation,
          data: locationTrendData,
          selectedMetals,
          selectedIndices,
          chartType,
          chartImages
        })
      });

      if (response.ok) {
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${selectedLocation.replace(/\s+/g, '_')}_trend_analysis_${new Date().toISOString().split('T')[0]}.pdf`;
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);

        toast({
          title: "Export Successful",
          description: `PDF report for ${selectedLocation} has been downloaded`,
        });
      } else {
        throw new Error('Failed to generate PDF');
      }
    } catch (error) {
      console.error('PDF export error:', error);
      toast({
        title: "Export Failed",
        description: "Failed to generate PDF report",
        variant: "destructive"
      });
    } finally {
      setExportingPdf(false);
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
            <Skeleton className="h-80 w-full" />
          </CardContent>
        </Card>
      </div>
    );
  }

  if (error) {
    return (
      <Alert variant="destructive">
        <BarChart3 className="h-4 w-4" />
        <AlertDescription>{error}</AlertDescription>
      </Alert>
    );
  }

  if (samples.length === 0) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center justify-center py-12">
          <BarChart3 className="h-12 w-12 text-muted-foreground mb-4" />
          <h3 className="text-lg font-medium mb-2">No data to visualize</h3>
          <p className="text-muted-foreground text-center">
            Upload sample data to see charts and analytics.
          </p>
        </CardContent>
      </Card>
    );
  }

  const concentrationData = getConcentrationData();
  const indicesData = getIndicesData();
  const hpiDistribution = getQualityDistribution('hpi');
  const heiDistribution = getQualityDistribution('hei');
  const cdDistribution = getQualityDistribution('cd');
  const npiDistribution = getQualityDistribution('npi');
  const temporalData = getTemporalData();

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Data Visualization</h2>
          <p className="text-muted-foreground">Charts and analytics for groundwater pollution data</p>
        </div>
        <Button variant="outline" size="sm" onClick={fetchSamples}>
          <RefreshCw className="mr-2 h-4 w-4" />
          Refresh
        </Button>
      </div>

      <Tabs value={selectedChart} onValueChange={setSelectedChart} className="w-full">
        <TabsList className="grid w-full grid-cols-5">
          <TabsTrigger value="concentrations">Concentrations</TabsTrigger>
          <TabsTrigger value="indices">Indices</TabsTrigger>
          <TabsTrigger value="distribution">Distribution</TabsTrigger>
          <TabsTrigger value="trends">Overall Trends</TabsTrigger>
          <TabsTrigger value="location-trends">Location Trends</TabsTrigger>
        </TabsList>

        <TabsContent value="concentrations" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Metal Concentrations</CardTitle>
              <CardDescription>
                Average, maximum, and minimum concentrations of heavy metals (mg/L)
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={400}>
                <BarChart data={concentrationData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="name" />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="average" fill={COLORS.blue} name="Average" />
                  <Bar dataKey="maximum" fill={COLORS.red} name="Maximum" />
                  <Bar dataKey="minimum" fill={COLORS.green} name="Minimum" />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="indices" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Pollution Indices Comparison</CardTitle>
              <CardDescription>
                Comparison of different pollution indices across samples
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={400}>
                <BarChart data={indicesData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="name" />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="HPI" fill={COLORS.purple} />
                  <Bar dataKey="HEI" fill={COLORS.orange} />
                  <Bar dataKey="CD" fill={COLORS.cyan} />
                  <Bar dataKey="NPI" fill={COLORS.pink} />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="distribution" className="space-y-6">
          <div className="grid gap-6 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>HPI Distribution</CardTitle>
                <CardDescription>Heavy Metal Pollution Index categories</CardDescription>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <PieChart>
                    <Pie
                      data={hpiDistribution}
                      cx="50%"
                      cy="50%"
                      labelLine={false}
                      label={({ name, percent }: any) => `${name} ${((percent as number) * 100).toFixed(0)}%`}
                      outerRadius={80}
                      fill="#8884d8"
                      dataKey="value"
                    >
                      {hpiDistribution.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>HEI Distribution</CardTitle>
                <CardDescription>Heavy Metal Evaluation Index categories</CardDescription>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <PieChart>
                    <Pie
                      data={heiDistribution}
                      cx="50%"
                      cy="50%"
                      labelLine={false}
                      label={({ name, percent }: any) => `${name} ${((percent as number) * 100).toFixed(0)}%`}
                      outerRadius={80}
                      fill="#8884d8"
                      dataKey="value"
                    >
                      {heiDistribution.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>CD Distribution</CardTitle>
                <CardDescription>Contamination Degree categories</CardDescription>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <PieChart>
                    <Pie
                      data={cdDistribution}
                      cx="50%"
                      cy="50%"
                      labelLine={false}
                      label={({ name, percent }: any) => `${name} ${((percent as number) * 100).toFixed(0)}%`}
                      outerRadius={80}
                      fill="#8884d8"
                      dataKey="value"
                    >
                      {cdDistribution.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>NPI Distribution</CardTitle>
                <CardDescription>Nemerow Pollution Index categories</CardDescription>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <PieChart>
                    <Pie
                      data={npiDistribution}
                      cx="50%"
                      cy="50%"
                      labelLine={false}
                      label={({ name, percent }: any) => `${name} ${((percent as number) * 100).toFixed(0)}%`}
                      outerRadius={80}
                      fill="#8884d8"
                      dataKey="value"
                    >
                      {npiDistribution.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="trends" className="space-y-6">
          {/* Enhanced Temporal Trends */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <TrendingUp className="h-5 w-5" />
                Overall Pollution Trends
              </CardTitle>
              <CardDescription>
                Pollution indices trends over time across all samples (chronological order)
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={400}>
                <LineChart data={temporalData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="index" label={{ value: "Sample Sequence", position: "insideBottom", offset: -5 }} />
                  <YAxis label={{ value: "Pollution Index Value", angle: -90, position: "insideLeft" }} />
                  <Tooltip 
                    content={({ active, payload, label }) => {
                      if (active && payload && payload.length) {
                        const data = payload[0].payload;
                        return (
                          <div className="bg-white p-3 border rounded-lg shadow-lg">
                            <p className="font-semibold mb-2">Sample #{label}</p>
                            <p className="text-xs text-gray-500 mb-2">{data.date}</p>
                            {payload.map((entry, index) => (
                              <p key={index} style={{ color: entry.color }}>
                                {entry.name}: {entry.value?.toFixed(2)}
                              </p>
                            ))}
                          </div>
                        );
                      }
                      return null;
                    }}
                  />
                  <Legend />
                  <Line type="monotone" dataKey="HPI" stroke={COLORS.purple} strokeWidth={2} dot={{ r: 3 }} />
                  <Line type="monotone" dataKey="HEI" stroke={COLORS.orange} strokeWidth={2} dot={{ r: 3 }} />
                  <Line type="monotone" dataKey="CD" stroke={COLORS.cyan} strokeWidth={2} dot={{ r: 3 }} />
                  <Line type="monotone" dataKey="NPI" stroke={COLORS.pink} strokeWidth={2} dot={{ r: 3 }} />
                </LineChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          {/* Enhanced Individual Location Trend Analysis */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <MapPin className="h-5 w-5" />
                Individual Location Trend Analysis
              </CardTitle>
              <CardDescription>
                Track pollution trends for specific locations over time. Perfect for monitoring repeated sampling at the same location.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {samples.length === 0 ? (
                <div className="text-center py-12 bg-amber-50 rounded-lg">
                  <TrendingUp className="h-12 w-12 mx-auto mb-4 text-amber-600" />
                  <h3 className="text-lg font-semibold text-amber-800 mb-2">No Data Available</h3>
                  <p className="text-amber-600 mb-4">Please add some sample data first to see location trends.</p>
                  <p className="text-sm text-amber-500">Go to the main page and add sample data using the Data Input tab.</p>
                </div>
              ) : getUniqueLocations().length === 0 ? (
                <div className="text-center py-12 bg-blue-50 rounded-lg">
                  <MapPin className="h-12 w-12 mx-auto mb-4 text-blue-600" />
                  <h3 className="text-lg font-semibold text-blue-800 mb-2">Processing Data</h3>
                  <p className="text-blue-600">Please wait while we process the location data...</p>
                </div>
              ) : (
                <>
                  {/* Quick Actions */}
                  <div className="bg-blue-50 p-4 rounded-lg">
                    <div className="flex items-center justify-between">
                      <div>
                        <h4 className="font-semibold text-blue-800">Generate Sample Trend Data</h4>
                        <p className="text-sm text-blue-600">Create sample data with multiple time points for testing location trends</p>
                      </div>
                      <Button
                        onClick={generateSampleTrendData}
                        disabled={generating}
                        className="bg-blue-600 hover:bg-blue-700"
                      >
                        {generating ? (
                          <>
                            <div className="animate-spin mr-2 h-4 w-4 border-2 border-current border-t-transparent rounded-full" />
                            Generating...
                          </>
                        ) : (
                          <>
                            <Database className="mr-2 h-4 w-4" />
                            Generate Trend Data
                          </>
                        )}
                      </Button>
                    </div>
                  </div>

                  {/* Location Statistics Summary */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <Card className="bg-gradient-to-br from-blue-50 to-blue-100">
                      <CardContent className="p-4">
                        <div className="flex items-center justify-between">
                          <div>
                            <p className="text-sm text-blue-600 font-medium">Unique Locations</p>
                            <p className="text-2xl font-bold text-blue-800">{getUniqueLocations().length}</p>
                          </div>
                          <MapPin className="h-8 w-8 text-blue-500" />
                        </div>
                      </CardContent>
                    </Card>
                    <Card className="bg-gradient-to-br from-green-50 to-green-100">
                      <CardContent className="p-4">
                        <div className="flex items-center justify-between">
                          <div>
                            <p className="text-sm text-green-600 font-medium">Locations with Trends</p>
                            <p className="text-2xl font-bold text-green-800">
                              {getUniqueLocations().filter(loc => loc.count > 1).length}
                            </p>
                          </div>
                          <TrendingUp className="h-8 w-8 text-green-500" />
                        </div>
                      </CardContent>
                    </Card>
                    <Card className="bg-gradient-to-br from-purple-50 to-purple-100">
                      <CardContent className="p-4">
                        <div className="flex items-center justify-between">
                          <div>
                            <p className="text-sm text-purple-600 font-medium">Total Samples</p>
                            <p className="text-2xl font-bold text-purple-800">{samples.length}</p>
                          </div>
                          <Database className="h-8 w-8 text-purple-500" />
                        </div>
                      </CardContent>
                    </Card>
                  </div>

                  {/* Enhanced Location Selector */}
                  <div className="space-y-4">
                    <div>
                      <label className="text-sm font-medium mb-2 block">Select Location for Trend Analysis</label>
                      <div className="flex items-center gap-4">
                        <div className="flex-1">
                          <Select value={selectedLocation} onValueChange={handleLocationChange}>
                            <SelectTrigger>
                              <SelectValue placeholder="Choose a location to analyze trends..." />
                            </SelectTrigger>
                            <SelectContent>
                              {getUniqueLocations().map((loc) => (
                                <SelectItem 
                                  key={loc.location} 
                                  value={loc.location}
                                >
                                  <div className="flex items-center justify-between w-full">
                                    <span>{loc.location}</span>
                                    <Badge variant="outline" className="ml-2">
                                      {loc.count} samples
                                    </Badge>
                                  </div>
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                        
                        <div className="flex gap-2">
                          <Button
                            variant={chartType === 'line' ? 'default' : 'outline'}
                            size="sm"
                            onClick={() => setChartType('line')}
                            disabled={locationTrendData.length === 0}
                          >
                            <LineChartIcon className="h-4 w-4 mr-1" />
                            Line
                          </Button>
                          <Button
                            variant={chartType === 'bar' ? 'default' : 'outline'}
                            size="sm"
                            onClick={() => setChartType('bar')}
                            disabled={locationTrendData.length === 0}
                          >
                            <BarChart3 className="h-4 w-4 mr-1" />
                            Bar
                          </Button>
                        </div>
                      </div>
                    </div>
                    
                    {/* Metal Selection */}
                    {locationTrendData.length > 0 && (
                      <div>
                        <label className="text-sm font-medium mb-2 block">Select Metals to Display</label>
                        <div className="flex flex-wrap gap-2">
                          {[
                            { key: 'arsenic', label: 'Arsenic (As)', color: '#ef4444' },
                            { key: 'cadmium', label: 'Cadmium (Cd)', color: '#f97316' },
                            { key: 'chromium', label: 'Chromium (Cr)', color: '#eab308' },
                            { key: 'lead', label: 'Lead (Pb)', color: '#84cc16' },
                            { key: 'mercury', label: 'Mercury (Hg)', color: '#22c55e' },
                            { key: 'nickel', label: 'Nickel (Ni)', color: '#06b6d4' },
                            { key: 'copper', label: 'Copper (Cu)', color: '#3b82f6' },
                            { key: 'zinc', label: 'Zinc (Zn)', color: '#8b5cf6' }
                          ].map((metal) => (
                            <Button
                              key={metal.key}
                              variant={selectedMetals.includes(metal.key) ? 'default' : 'outline'}
                              size="sm"
                              onClick={() => {
                                setSelectedMetals(prev => 
                                  prev.includes(metal.key) 
                                    ? prev.filter(m => m !== metal.key)
                                    : [...prev, metal.key]
                                );
                              }}
                              style={{
                                borderColor: selectedMetals.includes(metal.key) ? metal.color : undefined,
                                backgroundColor: selectedMetals.includes(metal.key) ? metal.color : undefined
                              }}
                            >
                              {metal.label}
                            </Button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Loading State */}
                  {trendLoading && (
                    <div className="flex items-center justify-center py-8">
                      <div className="animate-spin mr-3 h-6 w-6 border-2 border-blue-600 border-t-transparent rounded-full" />
                      <span className="text-blue-600">Loading location trend data...</span>
                    </div>
                  )}

                  {/* No Location Selected */}
                  {!selectedLocation && !trendLoading && (
                    <div className="text-center py-12 bg-gray-50 rounded-lg">
                      <MapPin className="h-12 w-12 mx-auto mb-4 text-gray-400" />
                      <h3 className="text-lg font-semibold text-gray-700 mb-2">Select a Location</h3>
                      <p className="text-gray-500">Choose a location from the dropdown above to view detailed trend analysis</p>
                    </div>
                  )}

                  {/* No Trend Data */}
                  {!trendLoading && selectedLocation && locationTrendData.length === 0 && (
                    <div className="text-center py-12 bg-amber-50 rounded-lg">
                      <TrendingUp className="h-12 w-12 mx-auto mb-4 text-amber-600" />
                      <h3 className="text-lg font-semibold text-amber-800 mb-2">No Trend Data Available</h3>
                      <p className="text-amber-600 mb-4">This location has only one sample or no historical data.</p>
                      <p className="text-sm text-amber-500">Add more samples for this location to see trends over time.</p>
                    </div>
                  )}

                  {/* Enhanced Trend Chart */}
                  {locationTrendData.length > 0 && !trendLoading && (
                    <div className="space-y-4">
                      {/* Location Info Header */}
                      <div className="bg-gradient-to-r from-blue-50 to-purple-50 p-4 rounded-lg">
                        <div className="flex items-center justify-between">
                          <div>
                            <h4 className="font-semibold text-lg text-blue-800">
                              {selectedLocation.split('_')[0]}
                            </h4>
                            <p className="text-sm text-blue-600">
                              Coordinates: ({selectedLocation.split('_')[1]}, {selectedLocation.split('_')[2]})
                            </p>
                          </div>
                          <div className="text-right">
                            <p className="text-sm text-gray-600">Total Samples</p>
                            <p className="text-2xl font-bold text-blue-600">{locationTrendData.length}</p>
                          </div>
                        </div>
                      </div>
                      
                      {/* Trend Chart */}
                      <div className="bg-white p-6 rounded-lg border shadow-sm">
                        <h4 className="font-semibold mb-4">Pollution Trends Over Time</h4>
                        
                        <ResponsiveContainer width="100%" height={400}>
                          {chartType === 'line' ? (
                            <LineChart data={getTrendChartData()}>
                              <CartesianGrid strokeDasharray="3 3" />
                              <XAxis 
                                dataKey="date" 
                                angle={-45}
                                textAnchor="end"
                                height={80}
                              />
                              <YAxis label={{ value: "Concentration (mg/L)", angle: -90, position: "insideLeft" }} />
                              <Tooltip 
                                content={({ active, payload, label }) => {
                                  if (active && payload && payload.length) {
                                    const data = payload[0].payload;
                                    return (
                                      <div className="bg-white p-3 border rounded-lg shadow-lg">
                                        <p className="font-semibold mb-2">{label}</p>
                                        <p className="text-xs text-gray-500 mb-2">{data.fullDate}</p>
                                        {payload.map((entry, index) => (
                                          <p key={index} style={{ color: entry.color }}>
                                            {entry.name}: {entry.value?.toFixed(4)} mg/L
                                          </p>
                                        ))}
                                      </div>
                                    );
                                  }
                                  return null;
                                }}
                              />
                              <Legend />
                              {selectedMetals.includes('arsenic') && (
                                <Line type="monotone" dataKey="arsenic" stroke="#ef4444" strokeWidth={2} name="Arsenic" dot={{ r: 4 }} />
                              )}
                              {selectedMetals.includes('cadmium') && (
                                <Line type="monotone" dataKey="cadmium" stroke="#f97316" strokeWidth={2} name="Cadmium" dot={{ r: 4 }} />
                              )}
                              {selectedMetals.includes('chromium') && (
                                <Line type="monotone" dataKey="chromium" stroke="#eab308" strokeWidth={2} name="Chromium" dot={{ r: 4 }} />
                              )}
                              {selectedMetals.includes('lead') && (
                                <Line type="monotone" dataKey="lead" stroke="#84cc16" strokeWidth={2} name="Lead" dot={{ r: 4 }} />
                              )}
                              {selectedMetals.includes('mercury') && (
                                <Line type="monotone" dataKey="mercury" stroke="#22c55e" strokeWidth={2} name="Mercury" dot={{ r: 4 }} />
                              )}
                              {selectedMetals.includes('nickel') && (
                                <Line type="monotone" dataKey="nickel" stroke="#06b6d4" strokeWidth={2} name="Nickel" dot={{ r: 4 }} />
                              )}
                              {selectedMetals.includes('copper') && (
                                <Line type="monotone" dataKey="copper" stroke="#3b82f6" strokeWidth={2} name="Copper" dot={{ r: 4 }} />
                              )}
                              {selectedMetals.includes('zinc') && (
                                <Line type="monotone" dataKey="zinc" stroke="#8b5cf6" strokeWidth={2} name="Zinc" dot={{ r: 4 }} />
                              )}
                            </LineChart>
                          ) : (
                            <BarChart data={getTrendChartData()}>
                              <CartesianGrid strokeDasharray="3 3" />
                              <XAxis 
                                dataKey="date" 
                                angle={-45}
                                textAnchor="end"
                                height={80}
                              />
                              <YAxis label={{ value: "Concentration (mg/L)", angle: -90, position: "insideLeft" }} />
                              <Tooltip />
                              <Legend />
                              {selectedMetals.includes('arsenic') && (
                                <Bar dataKey="arsenic" fill="#ef4444" name="Arsenic" />
                              )}
                              {selectedMetals.includes('cadmium') && (
                                <Bar dataKey="cadmium" fill="#f97316" name="Cadmium" />
                              )}
                              {selectedMetals.includes('chromium') && (
                                <Bar dataKey="chromium" fill="#eab308" name="Chromium" />
                              )}
                              {selectedMetals.includes('lead') && (
                                <Bar dataKey="lead" fill="#84cc16" name="Lead" />
                              )}
                              {selectedMetals.includes('mercury') && (
                                <Bar dataKey="mercury" fill="#22c55e" name="Mercury" />
                              )}
                              {selectedMetals.includes('nickel') && (
                                <Bar dataKey="nickel" fill="#06b6d4" name="Nickel" />
                              )}
                              {selectedMetals.includes('copper') && (
                                <Bar dataKey="copper" fill="#3b82f6" name="Copper" />
                              )}
                              {selectedMetals.includes('zinc') && (
                                <Bar dataKey="zinc" fill="#8b5cf6" name="Zinc" />
                              )}
                            </BarChart>
                          )}
                        </ResponsiveContainer>
                      </div>

                      {/* Enhanced Data Table */}
                      <div className="bg-gray-50 p-4 rounded-lg">
                        <h4 className="font-semibold mb-3">Historical Data Details</h4>
                        <div className="overflow-x-auto">
                          <table className="w-full text-sm">
                            <thead>
                              <tr className="border-b bg-gray-100">
                                <th className="text-left p-3 font-semibold">Date & Time</th>
                                <th className="text-left p-3 font-semibold">Sample ID</th>
                                <th className="text-right p-3 font-semibold">As</th>
                                <th className="text-right p-3 font-semibold">Cd</th>
                                <th className="text-right p-3 font-semibold">Cr</th>
                                <th className="text-right p-3 font-semibold">Pb</th>
                                <th className="text-right p-3 font-semibold">Hg</th>
                                <th className="text-right p-3 font-semibold">Ni</th>
                                <th className="text-right p-3 font-semibold">Cu</th>
                                <th className="text-right p-3 font-semibold">Zn</th>
                                <th className="text-right p-3 font-semibold">HPI</th>
                                <th className="text-center p-3 font-semibold">Status</th>
                              </tr>
                            </thead>
                            <tbody>
                              {locationTrendData.map((sample, index) => (
                                <tr key={index} className="border-b hover:bg-white transition-colors">
                                  <td className="p-3">
                                    <div>
                                      <p className="font-medium">{new Date(sample.createdAt).toLocaleDateString()}</p>
                                      <p className="text-xs text-gray-500">{new Date(sample.createdAt).toLocaleTimeString()}</p>
                                    </div>
                                  </td>
                                  <td className="p-3 font-medium">{sample.sampleId}</td>
                                  <td className="text-right p-3">{sample.arsenic?.toFixed(4) || 'N/A'}</td>
                                  <td className="text-right p-3">{sample.cadmium?.toFixed(4) || 'N/A'}</td>
                                  <td className="text-right p-3">{sample.chromium?.toFixed(4) || 'N/A'}</td>
                                  <td className="text-right p-3">{sample.lead?.toFixed(4) || 'N/A'}</td>
                                  <td className="text-right p-3">{sample.mercury?.toFixed(4) || 'N/A'}</td>
                                  <td className="text-right p-3">{sample.nickel?.toFixed(4) || 'N/A'}</td>
                                  <td className="text-right p-3">{sample.copper?.toFixed(4) || 'N/A'}</td>
                                  <td className="text-right p-3">{sample.zinc?.toFixed(4) || 'N/A'}</td>
                                  <td className="text-right p-3 font-semibold">{sample.hpi?.toFixed(2) || 'N/A'}</td>
                                  <td className="p-3 text-center">
                                    <Badge 
                                      variant={sample.hpiCategory === 'Clean' ? 'default' : 
                                              sample.hpiCategory === 'Moderate' ? 'secondary' : 'destructive'}
                                      className="text-xs"
                                    >
                                      {sample.hpiCategory}
                                    </Badge>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>

                      {/* Trend Analysis Summary */}
                      <div className="bg-gradient-to-r from-green-50 to-blue-50 p-4 rounded-lg">
                        <h4 className="font-semibold mb-3">Trend Analysis Summary</h4>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                          <div>
                            <p className="text-sm text-gray-600">Date Range</p>
                            <p className="font-semibold">
                              {new Date(locationTrendData[0]?.createdAt).toLocaleDateString()} - {new Date(locationTrendData[locationTrendData.length - 1]?.createdAt).toLocaleDateString()}
                            </p>
                          </div>
                          <div>
                            <p className="text-sm text-gray-600">Average HPI</p>
                            <p className="font-semibold">
                              {(locationTrendData.reduce((sum, s) => sum + (s.hpi || 0), 0) / locationTrendData.length).toFixed(2)}
                            </p>
                          </div>
                          <div>
                            <p className="text-sm text-gray-600">Trend Direction</p>
                            <p className="font-semibold">
                              {locationTrendData.length > 1 ? (
                                locationTrendData[locationTrendData.length - 1].hpi! > locationTrendData[0].hpi! ? (
                                  <span className="text-red-600">↑ Increasing</span>
                                ) : locationTrendData[locationTrendData.length - 1].hpi! < locationTrendData[0].hpi! ? (
                                  <span className="text-green-600">↓ Decreasing</span>
                                ) : (
                                  <span className="text-gray-600">→ Stable</span>
                                )
                              ) : (
                                <span className="text-gray-600">Insufficient data</span>
                              )}
                            </p>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="location-trends" className="space-y-6">
          {/* Individual Location Trend Analysis */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <MapPin className="h-5 w-5" />
                Individual Location Trend Analysis
              </CardTitle>
              <CardDescription>
                Track pollution trends for specific locations over time. Perfect for monitoring repeated sampling at the same location.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {samples.length === 0 ? (
                <div className="text-center py-12 bg-amber-50 rounded-lg">
                  <TrendingUp className="h-12 w-12 mx-auto mb-4 text-amber-600" />
                  <h3 className="text-lg font-semibold text-amber-800 mb-2">No Data Available</h3>
                  <p className="text-amber-600 mb-4">Please add some sample data first to see location trends.</p>
                  <p className="text-sm text-amber-500">Go to the main page and add sample data using the Data Input tab.</p>
                </div>
              ) : getUniqueLocations().length === 0 ? (
                <div className="text-center py-12 bg-blue-50 rounded-lg">
                  <MapPin className="h-12 w-12 mx-auto mb-4 text-blue-600" />
                  <h3 className="text-lg font-semibold text-blue-800 mb-2">Processing Data</h3>
                  <p className="text-blue-600">Please wait while we process the location data...</p>
                </div>
              ) : (
                <>
                  {/* Location Statistics Summary */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <Card className="bg-gradient-to-br from-blue-50 to-blue-100">
                      <CardContent className="p-4">
                        <div className="flex items-center justify-between">
                          <div>
                            <p className="text-sm text-blue-600 font-medium">Unique Locations</p>
                            <p className="text-2xl font-bold text-blue-800">{getUniqueLocations().length}</p>
                          </div>
                          <MapPin className="h-8 w-8 text-blue-500" />
                        </div>
                      </CardContent>
                    </Card>
                    <Card className="bg-gradient-to-br from-green-50 to-green-100">
                      <CardContent className="p-4">
                        <div className="flex items-center justify-between">
                          <div>
                            <p className="text-sm text-green-600 font-medium">Locations with Trends</p>
                            <p className="text-2xl font-bold text-green-800">
                              {getUniqueLocations().filter(loc => loc.count > 1).length}
                            </p>
                          </div>
                          <TrendingUp className="h-8 w-8 text-green-500" />
                        </div>
                      </CardContent>
                    </Card>
                    <Card className="bg-gradient-to-br from-purple-50 to-purple-100">
                      <CardContent className="p-4">
                        <div className="flex items-center justify-between">
                          <div>
                            <p className="text-sm text-purple-600 font-medium">Total Samples</p>
                            <p className="text-2xl font-bold text-purple-800">{samples.length}</p>
                          </div>
                          <Database className="h-8 w-8 text-purple-500" />
                        </div>
                      </CardContent>
                    </Card>
                  </div>

                  {/* Enhanced Location Selector */}
                  <div className="space-y-4">
                    <div>
                      <label className="text-sm font-medium mb-2 block">Select Location for Trend Analysis</label>
                      <div className="flex items-center gap-4">
                        <div className="flex-1">
                          <Select value={selectedLocation} onValueChange={handleLocationChange}>
                            <SelectTrigger>
                              <SelectValue placeholder="Choose a location to analyze trends..." />
                            </SelectTrigger>
                            <SelectContent>
                              {getUniqueLocations().map((loc) => (
                                <SelectItem 
                                  key={loc.location} 
                                  value={loc.location}
                                >
                                  <div className="flex items-center justify-between w-full">
                                    <span>{loc.location}</span>
                                    <Badge variant="outline" className="ml-2">
                                      {loc.count} samples
                                    </Badge>
                                  </div>
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                        
                        <div className="flex gap-2">
                          <Button
                            variant={chartType === 'line' ? 'default' : 'outline'}
                            size="sm"
                            onClick={() => setChartType('line')}
                            disabled={locationTrendData.length === 0}
                          >
                            <LineChartIcon className="h-4 w-4 mr-1" />
                            Line
                          </Button>
                          <Button
                            variant={chartType === 'bar' ? 'default' : 'outline'}
                            size="sm"
                            onClick={() => setChartType('bar')}
                            disabled={locationTrendData.length === 0}
                          >
                            <BarChart3 className="h-4 w-4 mr-1" />
                            Bar
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={exportToPdf}
                            disabled={locationTrendData.length === 0 || exportingPdf}
                            className="border-green-600 text-green-600 hover:bg-green-50"
                          >
                            {exportingPdf ? (
                              <>
                                <div className="animate-spin mr-1 h-4 w-4 border-2 border-green-600 border-t-transparent rounded-full" />
                                Exporting...
                              </>
                            ) : (
                              <>
                                <Download className="h-4 w-4 mr-1" />
                                Export PDF
                              </>
                            )}
                          </Button>
                        </div>
                      </div>
                    </div>

                    {/* Metal Selection Buttons */}
                    {locationTrendData.length > 0 && (
                      <div className="space-y-2">
                        <label className="text-sm font-medium">Select Metals to Display:</label>
                        <div className="flex flex-wrap gap-2">
                          {[
                            { key: 'arsenic', label: 'Arsenic', color: 'bg-blue-500' },
                            { key: 'cadmium', label: 'Cadmium', color: 'bg-red-500' },
                            { key: 'chromium', label: 'Chromium', color: 'bg-green-500' },
                            { key: 'lead', label: 'Lead', color: 'bg-yellow-500' },
                            { key: 'mercury', label: 'Mercury', color: 'bg-purple-500' },
                            { key: 'nickel', label: 'Nickel', color: 'bg-orange-500' },
                            { key: 'copper', label: 'Copper', color: 'bg-cyan-500' },
                            { key: 'zinc', label: 'Zinc', color: 'bg-pink-500' }
                          ].map((metal) => (
                            <Button
                              key={metal.key}
                              variant={selectedMetals.includes(metal.key) ? 'default' : 'outline'}
                              size="sm"
                              onClick={() => {
                                setSelectedMetals(prev => 
                                  prev.includes(metal.key) 
                                    ? prev.filter(m => m !== metal.key)
                                    : [...prev, metal.key]
                                );
                              }}
                              className={selectedMetals.includes(metal.key) ? metal.color : ''}
                            >
                              {metal.label}
                            </Button>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Pollution Indices Selection Buttons */}
                    {locationTrendData.length > 0 && (
                      <div className="space-y-2">
                        <label className="text-sm font-medium">Select Pollution Indices to Display:</label>
                        <div className="flex flex-wrap gap-2">
                          {[
                            { key: 'hpi', label: 'HPI', color: 'bg-purple-500' },
                            { key: 'hei', label: 'HEI', color: 'bg-orange-500' },
                            { key: 'cd', label: 'CD', color: 'bg-cyan-500' },
                            { key: 'npi', label: 'NPI', color: 'bg-pink-500' }
                          ].map((index) => (
                            <Button
                              key={index.key}
                              variant={selectedIndices.includes(index.key) ? 'default' : 'outline'}
                              size="sm"
                              onClick={() => {
                                setSelectedIndices(prev => 
                                  prev.includes(index.key) 
                                    ? prev.filter(i => i !== index.key)
                                    : [...prev, index.key]
                                );
                              }}
                              className={selectedIndices.includes(index.key) ? index.color : ''}
                            >
                              {index.label}
                            </Button>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Loading State */}
                    {trendLoading && (
                      <div className="flex items-center justify-center py-8">
                        <div className="animate-spin mr-3 h-6 w-6 border-2 border-current border-t-transparent rounded-full" />
                        <span>Loading location trend data...</span>
                      </div>
                    )}

                    {/* No Location Selected */}
                    {!trendLoading && !selectedLocation && (
                      <div className="text-center py-12 bg-gray-50 rounded-lg">
                        <MapPin className="h-12 w-12 mx-auto mb-4 text-gray-400" />
                        <h3 className="text-lg font-semibold text-gray-700 mb-2">Select a Location</h3>
                        <p className="text-gray-500">Choose a location from the dropdown to view trend analysis.</p>
                      </div>
                    )}

                    {/* Location Trend Charts */}
                    {!trendLoading && selectedLocation && locationTrendData.length > 0 && (
                      <div className="space-y-6">
                        {/* Trend Chart */}
                        <Card>
                          <CardHeader>
                            <CardTitle className="flex items-center gap-2">
                              <TrendingUp className="h-5 w-5" />
                              Pollution Trends for {selectedLocation}
                            </CardTitle>
                            <CardDescription>
                              Metal concentration changes over time for {selectedLocation}
                            </CardDescription>
                          </CardHeader>
                          <CardContent id="metal-concentration-chart">
                            <ResponsiveContainer width="100%" height={400}>
                              {chartType === 'line' ? (
                                <LineChart data={getTrendChartData()}>
                                  <CartesianGrid strokeDasharray="3 3" />
                                  <XAxis dataKey="date" />
                                  <YAxis />
                                  <Tooltip 
                                    content={({ active, payload }) => {
                                      if (active && payload && payload.length) {
                                        const data = payload[0].payload;
                                        return (
                                          <div className="bg-white p-3 border rounded shadow-lg">
                                            <p className="font-semibold">{data.fullDate}</p>
                                            {selectedMetals.map(metal => (
                                              <p key={metal} className="text-sm">
                                                {metal.charAt(0).toUpperCase() + metal.slice(1)}: {data[metal]} mg/L
                                              </p>
                                            ))}
                                            <p className="text-sm font-semibold mt-1">HPI: {data.hpi}</p>
                                          </div>
                                        );
                                      }
                                      return null;
                                    }}
                                  />
                                  <Legend />
                                  {selectedMetals.map((metal, index) => (
                                    <Line
                                      key={metal}
                                      type="monotone"
                                      dataKey={metal}
                                      stroke={['#3b82f6', '#ef4444', '#22c55e', '#eab308', '#a855f7', '#f97316', '#06b6d4', '#ec4899'][index]}
                                      strokeWidth={2}
                                      dot={{ r: 4 }}
                                    />
                                  ))}
                                </LineChart>
                              ) : (
                                <BarChart data={getTrendChartData()}>
                                  <CartesianGrid strokeDasharray="3 3" />
                                  <XAxis dataKey="date" />
                                  <YAxis />
                                  <Tooltip />
                                  <Legend />
                                  {selectedMetals.map((metal, index) => (
                                    <Bar
                                      key={metal}
                                      dataKey={metal}
                                      fill={['#3b82f6', '#ef4444', '#22c55e', '#eab308', '#a855f7', '#f97316', '#06b6d4', '#ec4899'][index]}
                                    />
                                  ))}
                                </BarChart>
                              )}
                            </ResponsiveContainer>
                          </CardContent>
                        </Card>

                        {/* Pollution Indices Trends Chart */}
                        <Card>
                          <CardHeader>
                            <CardTitle className="flex items-center gap-2">
                              <TrendingUp className="h-5 w-5" />
                              Pollution Indices Trends for {selectedLocation}
                            </CardTitle>
                            <CardDescription>
                              Pollution index changes over time for {selectedLocation}
                            </CardDescription>
                          </CardHeader>
                          <CardContent id="pollution-index-chart">
                            <ResponsiveContainer width="100%" height={400}>
                              {chartType === 'line' ? (
                                <LineChart data={getTrendChartData()}>
                                  <CartesianGrid strokeDasharray="3 3" />
                                  <XAxis dataKey="date" />
                                  <YAxis />
                                  <Tooltip 
                                    content={({ active, payload }) => {
                                      if (active && payload && payload.length) {
                                        const data = payload[0].payload;
                                        return (
                                          <div className="bg-white p-3 border rounded shadow-lg">
                                            <p className="font-semibold">{data.fullDate}</p>
                                            {selectedIndices.map(index => (
                                              <p key={index} className="text-sm">
                                                {index.toUpperCase()}: {data[index]}
                                              </p>
                                            ))}
                                          </div>
                                        );
                                      }
                                      return null;
                                    }}
                                  />
                                  <Legend />
                                  {selectedIndices.map((index, idx) => (
                                    <Line
                                      key={index}
                                      type="monotone"
                                      dataKey={index}
                                      stroke={['#a855f7', '#f97316', '#06b6d4', '#ec4899'][idx]}
                                      strokeWidth={2}
                                      dot={{ r: 4 }}
                                    />
                                  ))}
                                </LineChart>
                              ) : (
                                <BarChart data={getTrendChartData()}>
                                  <CartesianGrid strokeDasharray="3 3" />
                                  <XAxis dataKey="date" />
                                  <YAxis />
                                  <Tooltip />
                                  <Legend />
                                  {selectedIndices.map((index, idx) => (
                                    <Bar
                                      key={index}
                                      dataKey={index}
                                      fill={['#a855f7', '#f97316', '#06b6d4', '#ec4899'][idx]}
                                    />
                                  ))}
                                </BarChart>
                              )}
                            </ResponsiveContainer>
                          </CardContent>
                        </Card>

                        {/* Historical Data Table */}
                        <Card>
                          <CardHeader>
                            <CardTitle>Historical Data for {selectedLocation}</CardTitle>
                            <CardDescription>
                              Detailed sample data for {selectedLocation} sorted by date
                            </CardDescription>
                          </CardHeader>
                          <CardContent>
                            <div className="overflow-x-auto">
                              <table className="w-full text-sm">
                                <thead>
                                  <tr className="border-b">
                                    <th className="text-left p-2">Sample ID</th>
                                    <th className="text-left p-2">Date</th>
                                    <th className="text-left p-2">As</th>
                                    <th className="text-left p-2">Cd</th>
                                    <th className="text-left p-2">Cr</th>
                                    <th className="text-left p-2">Pb</th>
                                    <th className="text-left p-2">Hg</th>
                                    <th className="text-left p-2">Ni</th>
                                    <th className="text-left p-2">Cu</th>
                                    <th className="text-left p-2">Zn</th>
                                    <th className="text-left p-2">HPI</th>
                                    <th className="text-left p-2">Status</th>
                                  </tr>
                                </thead>
                                <tbody>
                                  {locationTrendData.map((sample, index) => (
                                    <tr key={sample.id} className="border-b hover:bg-gray-50">
                                      <td className="p-2 font-medium">{sample.sampleId}</td>
                                      <td className="p-2">{new Date(sample.createdAt).toLocaleDateString()}</td>
                                      <td className="p-2">{sample.arsenic}</td>
                                      <td className="p-2">{sample.cadmium}</td>
                                      <td className="p-2">{sample.chromium}</td>
                                      <td className="p-2">{sample.lead}</td>
                                      <td className="p-2">{sample.mercury}</td>
                                      <td className="p-2">{sample.nickel}</td>
                                      <td className="p-2">{sample.copper}</td>
                                      <td className="p-2">{sample.zinc}</td>
                                      <td className="p-2 font-semibold">{sample.hpi?.toFixed(2)}</td>
                                      <td className="p-2">
                                        <Badge 
                                          variant={sample.hpiCategory === 'Clean' ? 'default' : 
                                                  sample.hpiCategory === 'Moderate' ? 'secondary' : 'destructive'}
                                          className="text-xs"
                                        >
                                          {sample.hpiCategory}
                                        </Badge>
                                      </td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          </CardContent>
                        </Card>

                        {/* Trend Analysis Summary */}
                        <div className="bg-gradient-to-r from-green-50 to-blue-50 p-4 rounded-lg">
                          <h4 className="font-semibold mb-3">Trend Analysis Summary</h4>
                          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                            <div>
                              <p className="text-sm text-gray-600">Date Range</p>
                              <p className="font-semibold">
                                {new Date(locationTrendData[0]?.createdAt).toLocaleDateString()} - {new Date(locationTrendData[locationTrendData.length - 1]?.createdAt).toLocaleDateString()}
                              </p>
                            </div>
                            <div>
                              <p className="text-sm text-gray-600">Average HPI</p>
                              <p className="font-semibold">
                                {(locationTrendData.reduce((sum, s) => sum + (s.hpi || 0), 0) / locationTrendData.length).toFixed(2)}
                              </p>
                            </div>
                            <div>
                              <p className="text-sm text-gray-600">Trend Direction</p>
                              <p className="font-semibold">
                                {locationTrendData.length > 1 ? (
                                  locationTrendData[locationTrendData.length - 1].hpi! > locationTrendData[0].hpi! ? (
                                    <span className="text-red-600">↑ Increasing</span>
                                  ) : locationTrendData[locationTrendData.length - 1].hpi! < locationTrendData[0].hpi! ? (
                                    <span className="text-green-600">↓ Decreasing</span>
                                  ) : (
                                    <span className="text-gray-600">→ Stable</span>
                                  )
                                ) : (
                                  <span className="text-gray-600">Insufficient data</span>
                                )}
                              </p>
                            </div>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}