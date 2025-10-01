'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Loader2, AlertCircle, CheckCircle } from 'lucide-react';
import { toast } from '@/hooks/use-toast';

const formSchema = z.object({
  sampleId: z.string().min(1, 'Sample ID is required'),
  location: z.string().min(1, 'Location is required'),
  latitude: z.number().min(-90).max(90, 'Latitude must be between -90 and 90'),
  longitude: z.number().min(-180).max(180, 'Longitude must be between -180 and 180'),
  As: z.number().min(0, 'Arsenic concentration must be non-negative'),
  Cd: z.number().min(0, 'Cadmium concentration must be non-negative'),
  Cr: z.number().min(0, 'Chromium concentration must be non-negative'),
  Pb: z.number().min(0, 'Lead concentration must be non-negative'),
  Hg: z.number().min(0, 'Mercury concentration must be non-negative'),
  Ni: z.number().min(0, 'Nickel concentration must be non-negative'),
  Cu: z.number().min(0, 'Copper concentration must be non-negative'),
  Zn: z.number().min(0, 'Zinc concentration must be non-negative'),
});

type FormData = z.infer<typeof formSchema>;

interface ManualEntryFormProps {
  onSuccess: () => void;
}

export function ManualEntryForm({ onSuccess }: ManualEntryFormProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<any>(null);

  const form = useForm<FormData>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      sampleId: '',
      location: '',
      latitude: 0,
      longitude: 0,
      As: 0,
      Cd: 0,
      Cr: 0,
      Pb: 0,
      Hg: 0,
      Ni: 0,
      Cu: 0,
      Zn: 0,
    },
  });

  const onSubmit = async (data: FormData) => {
    setIsSubmitting(true);
    setError(null);
    setResult(null);

    try {
      const concentrations = {
        As: data.As,
        Cd: data.Cd,
        Cr: data.Cr,
        Pb: data.Pb,
        Hg: data.Hg,
        Ni: data.Ni,
        Cu: data.Cu,
        Zn: data.Zn,
      };

      const response = await fetch('/api/calculate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          sampleId: data.sampleId,
          location: data.location,
          latitude: data.latitude,
          longitude: data.longitude,
          concentrations,
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || 'Calculation failed');
      }

      setResult(result);
      form.reset();
      
      toast({
        title: "Success",
        description: "Sample processed and calculated successfully!",
      });

      onSuccess();

    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Calculation failed';
      setError(errorMessage);
      toast({
        title: "Error",
        description: errorMessage,
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Manual Sample Entry</CardTitle>
      </CardHeader>
      <CardContent>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="sampleId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Sample ID</FormLabel>
                    <FormControl>
                      <Input placeholder="e.g., S001" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="location"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Location Name</FormLabel>
                    <FormControl>
                      <Input placeholder="e.g., Site A" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="latitude"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Latitude</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        step="any"
                        placeholder="e.g., 40.7128"
                        {...field}
                        onChange={(e) => field.onChange(parseFloat(e.target.value) || 0)}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="longitude"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Longitude</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        step="any"
                        placeholder="e.g., -74.0060"
                        {...field}
                        onChange={(e) => field.onChange(parseFloat(e.target.value) || 0)}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <div className="space-y-2">
              <Label className="text-sm font-medium">Heavy Metal Concentrations (mg/L)</Label>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                {[
                  { name: 'As', label: 'Arsenic (As)' },
                  { name: 'Cd', label: 'Cadmium (Cd)' },
                  { name: 'Cr', label: 'Chromium (Cr)' },
                  { name: 'Pb', label: 'Lead (Pb)' },
                  { name: 'Hg', label: 'Mercury (Hg)' },
                  { name: 'Ni', label: 'Nickel (Ni)' },
                  { name: 'Cu', label: 'Copper (Cu)' },
                  { name: 'Zn', label: 'Zinc (Zn)' },
                ].map((metal) => (
                  <FormField
                    key={metal.name}
                    control={form.control}
                    name={metal.name as keyof FormData}
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-xs">{metal.label}</FormLabel>
                        <FormControl>
                          <Input
                            type="number"
                            step="any"
                            placeholder="0.000"
                            {...field}
                            onChange={(e) => field.onChange(parseFloat(e.target.value) || 0)}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                ))}
              </div>
            </div>

            {error && (
              <Alert variant="destructive">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}

            {result && (
              <Alert>
                <CheckCircle className="h-4 w-4" />
                <AlertDescription>
                  <div className="space-y-1">
                    <p className="font-medium">Sample processed successfully!</p>
                    <p className="text-sm">
                      HPI: {result.result.indices.hpi.toFixed(2)} ({result.result.indices.hpiCategory}) | 
                      HEI: {result.result.indices.hei.toFixed(2)} ({result.result.indices.heiCategory})
                    </p>
                  </div>
                </AlertDescription>
              </Alert>
            )}

            <Button type="submit" disabled={isSubmitting} className="w-full">
              {isSubmitting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Processing...
                </>
              ) : (
                'Calculate Indices'
              )}
            </Button>
          </form>
        </Form>
      </CardContent>
    </Card>
  );
}