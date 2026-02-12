import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { useDataCollection } from '@/integrations/v3.1/api';

export function CollectionControlPanel() {
  const { status, progress, result, error, startCollection } = useDataCollection();
  const [selectedCountries, setSelectedCountries] = useState(['SG', 'MY', 'TH', 'VN']);

  const handleStartCollection = () => {
    startCollection(selectedCountries as any);
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>v3.1 数据采集控制</CardTitle>
        <CardDescription>从14个数据源批量采集商品数据</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div>
          <label className="text-sm font-medium">选择国家</label>
          <div className="flex gap-2 mt-2">
            {['SG', 'MY', 'TH', 'VN'].map(country => (
              <label key={country} className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={selectedCountries.includes(country)}
                  onChange={(e) => {
                    if (e.target.checked) {
                      setSelectedCountries([...selectedCountries, country]);
                    } else {
                      setSelectedCountries(selectedCountries.filter(c => c !== country));
                    }
                  }}
                />
                <span>{country}</span>
              </label>
            ))}
          </div>
        </div>

        {status === 'idle' && (
          <Button onClick={handleStartCollection} className="w-full">
            开始采集
          </Button>
        )}

        {status === 'collecting' && (
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span>采集进度</span>
              <span>{progress}%</span>
            </div>
            <Progress value={progress} />
          </div>
        )}

        {status === 'completed' && result && (
          <div className="p-4 bg-green-50 dark:bg-green-900/20 rounded-lg">
            <p className="text-green-700 dark:text-green-400 font-medium">采集完成!</p>
            <p className="text-sm text-green-600 dark:text-green-500">
              成功: {result.successful_sources}/{result.total_sources} | 商品数: {result.total_products}
            </p>
          </div>
        )}

        {status === 'error' && error && (
          <div className="p-4 bg-red-50 dark:bg-red-900/20 rounded-lg">
            <p className="text-red-700 dark:text-red-400 font-medium">采集失败</p>
            <p className="text-sm text-red-600 dark:text-red-500">{error}</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
