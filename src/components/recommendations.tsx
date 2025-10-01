'use client';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { ActionPlanModal } from '@/components/action-plan-modal';
import { useState } from 'react';
import { 
  Lightbulb, 
  AlertTriangle, 
  Shield, 
  Leaf, 
  Filter,
  Droplets,
  Factory,
  TreePine,
  Beaker,
  ExternalLink,
  CheckCircle
} from 'lucide-react';

interface Recommendation {
  metal: string;
  problem: string;
  whoLink: string;
  topRecommendation: {
    solution: string;
    reason: string;
    effectiveness: 'High' | 'Medium' | 'Low';
    cost: 'Low' | 'Medium' | 'High';
    icon: React.ReactNode;
  };
  alternative: {
    solution: string;
    reason: string;
    effectiveness: 'High' | 'Medium' | 'Low';
    cost: 'Low' | 'Medium' | 'High';
    icon: React.ReactNode;
  };
}

interface RecommendationsProps {
  samples: any[];
}

export function Recommendations({ samples }: RecommendationsProps) {
  const [selectedMetal, setSelectedMetal] = useState<string>('');
  const [selectedRecommendation, setSelectedRecommendation] = useState<string>('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const getContaminantRecommendations = (): Recommendation[] => {
    const recommendations: Recommendation[] = [];
    
    // Check for high contamination in samples
    const contaminatedSamples = samples.filter(sample => 
      sample.hpiCategory === 'High' || sample.heiCategory === 'High' || sample.npiCategory === 'Severe'
    );

    if (contaminatedSamples.length === 0) {
      return [];
    }

    // Analyze which metals are causing high contamination
    const metalContamination: { [key: string]: number } = {};
    const whoStandards: { [key: string]: number } = {
      arsenic: 0.01,
      cadmium: 0.003,
      chromium: 0.05,
      lead: 0.01,
      mercury: 0.001,
      nickel: 0.07,
      copper: 2.0,
      zinc: 3.0
    };

    contaminatedSamples.forEach(sample => {
      Object.entries(whoStandards).forEach(([metal, standard]) => {
        const concentration = sample[metal as keyof typeof sample] as number;
        if (concentration > standard) {
          metalContamination[metal] = (metalContamination[metal] || 0) + 1;
        }
      });
    });

    // Generate recommendations for each contaminated metal
    Object.entries(metalContamination).forEach(([metal, count]) => {
      const metalName = metal.charAt(0).toUpperCase() + metal.slice(1);
      
      switch (metal) {
        case 'arsenic':
          recommendations.push({
            metal: metalName,
            problem: `High concentration of Arsenic detected in ${count} sample(s)`,
            whoLink: 'https://www.who.int/news-room/fact-sheets/detail/arsenic',
            topRecommendation: {
              solution: 'Community-Level Arsenic Removal Filter',
              reason: 'Highly effective for drinking water sources; moderate cost',
              effectiveness: 'High',
              cost: 'Medium',
              icon: <Filter className="h-5 w-5" />
            },
            alternative: {
              solution: 'Phytoremediation using ferns',
              reason: 'Long-term soil/water improvement using natural processes',
              effectiveness: 'Medium',
              cost: 'Low',
              icon: <Leaf className="h-5 w-5" />
            }
          });
          break;
          
        case 'lead':
          recommendations.push({
            metal: metalName,
            problem: `High concentration of Lead detected in ${count} sample(s)`,
            whoLink: 'https://www.who.int/news-room/fact-sheets/detail/lead',
            topRecommendation: {
              solution: 'Activated Carbon Filtration System',
              reason: 'Proven technology for lead removal; relatively low maintenance',
              effectiveness: 'High',
              cost: 'Medium',
              icon: <Filter className="h-5 w-5" />
            },
            alternative: {
              solution: 'Reverse Osmosis Treatment',
              reason: 'Comprehensive removal of multiple contaminants including lead',
              effectiveness: 'High',
              cost: 'High',
              icon: <Droplets className="h-5 w-5" />
            }
          });
          break;
          
        case 'mercury':
          recommendations.push({
            metal: metalName,
            problem: `High concentration of Mercury detected in ${count} sample(s)`,
            whoLink: 'https://www.who.int/news-room/fact-sheets/detail/mercury-and-health',
            topRecommendation: {
              solution: 'Activated Carbon with Sulfur Impregnation',
              reason: 'Specialized treatment for mercury removal; high efficiency',
              effectiveness: 'High',
              cost: 'High',
              icon: <Beaker className="h-5 w-5" />
            },
            alternative: {
              solution: 'Constructed Wetlands',
              reason: 'Natural treatment system; low operational costs',
              effectiveness: 'Medium',
              cost: 'Low',
              icon: <TreePine className="h-5 w-5" />
            }
          });
          break;
          
        case 'cadmium':
          recommendations.push({
            metal: metalName,
            problem: `High concentration of Cadmium detected in ${count} sample(s)`,
            whoLink: 'https://www.who.int/news-room/fact-sheets/detail/cadmium',
            topRecommendation: {
              solution: 'Ion Exchange Resin Treatment',
              reason: 'Selective removal of cadmium ions; reusable media',
              effectiveness: 'High',
              cost: 'Medium',
              icon: <Factory className="h-5 w-5" />
            },
            alternative: {
              solution: 'Chemical Precipitation',
              reason: 'Cost-effective for large volumes; well-established process',
              effectiveness: 'Medium',
              cost: 'Low',
              icon: <Beaker className="h-5 w-5" />
            }
          });
          break;
          
        default:
          recommendations.push({
            metal: metalName,
            problem: `High concentration of ${metalName} detected in ${count} sample(s)`,
            whoLink: 'https://www.who.int/teams/environment-climate-change-and-health/water-sanitation-and-health/chemical-hazards/drinking-water-quality',
            topRecommendation: {
              solution: 'Multi-Stage Filtration System',
              reason: 'Comprehensive treatment for various heavy metals',
              effectiveness: 'High',
              cost: 'Medium',
              icon: <Filter className="h-5 w-5" />
            },
            alternative: {
              solution: 'Phytoremediation',
              reason: 'Eco-friendly solution using hyperaccumulator plants',
              effectiveness: 'Medium',
              cost: 'Low',
              icon: <Leaf className="h-5 w-5" />
            }
          });
      }
    });

    return recommendations;
  };

  const recommendations = getContaminantRecommendations();

  if (recommendations.length === 0) {
    return null;
  }

  const getEffectivenessColor = (effectiveness: string) => {
    switch (effectiveness) {
      case 'High': return 'bg-green-100 text-green-800';
      case 'Medium': return 'bg-yellow-100 text-yellow-800';
      case 'Low': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getCostColor = (cost: string) => {
    switch (cost) {
      case 'Low': return 'bg-green-100 text-green-800';
      case 'Medium': return 'bg-yellow-100 text-yellow-800';
      case 'High': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const viewActionPlan = (metal: string, recommendation: string) => {
    setSelectedMetal(metal);
    setSelectedRecommendation(recommendation);
    setIsModalOpen(true);
  };

  return (
    <div className="space-y-6">
      <Alert className="border-orange-200 bg-orange-50">
        <AlertTriangle className="h-4 w-4 text-orange-600" />
        <AlertDescription className="text-orange-800">
          <strong>Contamination Detected:</strong> Automated recommendations generated based on your water quality analysis results.
        </AlertDescription>
      </Alert>

      {recommendations.map((rec, index) => (
        <Card key={index} className="border-orange-200 bg-orange-50/50">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-orange-800">
              <AlertTriangle className="h-5 w-5" />
              {rec.metal} Contamination
            </CardTitle>
            <CardDescription className="text-orange-700">
              {rec.problem}
            </CardDescription>
            <div className="mt-2">
              <a 
                href={rec.whoLink} 
                target="_blank" 
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-sm text-blue-600 hover:text-blue-800 underline"
              >
                <ExternalLink className="h-3 w-3" />
                WHO Fact Sheet
              </a>
            </div>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Top Recommendation */}
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <Shield className="h-5 w-5 text-green-600" />
                <h4 className="font-semibold text-green-800">Top Recommendation</h4>
              </div>
              <div className="bg-white rounded-lg p-4 border border-green-200">
                <div className="flex items-start gap-3">
                  <div className="mt-1">
                    {rec.topRecommendation.icon}
                  </div>
                  <div className="flex-1">
                    <h5 className="font-medium text-green-800 mb-2">
                      {rec.topRecommendation.solution}
                    </h5>
                    <p className="text-sm text-green-700 mb-3">
                      {rec.topRecommendation.reason}
                    </p>
                    <div className="flex gap-2 mb-3">
                      <Badge className={getEffectivenessColor(rec.topRecommendation.effectiveness)}>
                        Effectiveness: {rec.topRecommendation.effectiveness}
                      </Badge>
                      <Badge className={getCostColor(rec.topRecommendation.cost)}>
                        Cost: {rec.topRecommendation.cost}
                      </Badge>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Alternative Solution */}
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <Leaf className="h-5 w-5 text-blue-600" />
                <h4 className="font-semibold text-blue-800">Alternative Solution</h4>
              </div>
              <div className="bg-white rounded-lg p-4 border border-blue-200">
                <div className="flex items-start gap-3">
                  <div className="mt-1">
                    {rec.alternative.icon}
                  </div>
                  <div className="flex-1">
                    <h5 className="font-medium text-blue-800 mb-2">
                      {rec.alternative.solution}
                    </h5>
                    <p className="text-sm text-blue-700 mb-3">
                      {rec.alternative.reason}
                    </p>
                    <div className="flex gap-2">
                      <Badge className={getEffectivenessColor(rec.alternative.effectiveness)}>
                        Effectiveness: {rec.alternative.effectiveness}
                      </Badge>
                      <Badge className={getCostColor(rec.alternative.cost)}>
                        Cost: {rec.alternative.cost}
                      </Badge>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Call to Action */}
            <div className="flex justify-center pt-4">
              <Button 
                onClick={() => viewActionPlan(rec.metal, rec.topRecommendation.solution)}
                className="bg-orange-600 hover:bg-orange-700 text-white"
              >
                <ExternalLink className="mr-2 h-4 w-4" />
                View Action Plan
              </Button>
            </div>
          </CardContent>
        </Card>
      ))}

      <Alert>
        <Lightbulb className="h-4 w-4" />
        <AlertDescription>
          <strong>Next Steps:</strong> Consult with local environmental authorities and water treatment specialists before implementing any remediation solutions. 
          Consider conducting additional testing to confirm contamination levels and monitor treatment effectiveness.
        </AlertDescription>
      </Alert>

      {/* Action Plan Modal */}
      <ActionPlanModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        metal={selectedMetal}
        recommendation={selectedRecommendation}
      />
    </div>
  );
}