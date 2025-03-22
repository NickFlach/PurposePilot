import { useState } from 'react';
import { Loader2, FileText, CreditCard, ExternalLink } from 'lucide-react';
import { 
  Table, 
  TableBody, 
  TableCaption, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@/components/ui/collapsible';
import { useQuery } from '@tanstack/react-query';

interface BillingHistoryItem {
  id: string;
  amountPaid: number;
  currency: string;
  status: string;
  created: string;
  periodStart: string;
  periodEnd: string;
  receiptUrl: string | null;
  pdfUrl: string | null;
}

export function BillingHistory() {
  const [isOpen, setIsOpen] = useState(false);
  
  const { data, isLoading, error } = useQuery({
    queryKey: ['/api/subscription/billing-history'],
    queryFn: async () => {
      const res = await fetch('/api/subscription/billing-history');
      if (!res.ok) throw new Error('Failed to fetch billing history');
      const data = await res.json();
      return data.billingHistory as BillingHistoryItem[];
    },
    enabled: isOpen // Only fetch when the collapsible is open
  });
  
  // Format currency for display
  const formatCurrency = (amount: number, currency: string) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currency.toUpperCase(),
    }).format(amount);
  };
  
  // Format date for display
  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString();
  };
  
  // Get status badge variant
  const getStatusBadge = (status: string) => {
    switch(status) {
      case 'paid':
        return 'default';
      case 'open':
        return 'secondary';
      case 'uncollectible':
        return 'destructive';
      default:
        return 'outline';
    }
  };

  return (
    <Collapsible
      open={isOpen}
      onOpenChange={setIsOpen}
      className="border rounded-lg p-2 mt-4"
    >
      <CollapsibleTrigger asChild>
        <Button variant="ghost" className="w-full flex items-center gap-2 justify-between">
          <div className="flex items-center gap-2">
            <CreditCard className="h-4 w-4" />
            <span>Billing History</span>
          </div>
          <span className="text-xs text-muted-foreground">
            {isOpen ? 'Hide' : 'View'}
          </span>
        </Button>
      </CollapsibleTrigger>
      <CollapsibleContent className="px-4 pb-4">
        {isLoading ? (
          <div className="flex justify-center py-6">
            <Loader2 className="h-6 w-6 animate-spin text-primary" />
          </div>
        ) : error ? (
          <div className="text-center py-6 text-destructive">
            Failed to load billing history
          </div>
        ) : data && data.length > 0 ? (
          <Table>
            <TableCaption>Your recent billing history</TableCaption>
            <TableHeader>
              <TableRow>
                <TableHead>Date</TableHead>
                <TableHead>Invoice</TableHead>
                <TableHead>Amount</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Period</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.map((item) => (
                <TableRow key={item.id}>
                  <TableCell className="font-medium">
                    {formatDate(item.created)}
                  </TableCell>
                  <TableCell>
                    {item.id.substring(0, 8)}...
                  </TableCell>
                  <TableCell>
                    {formatCurrency(item.amountPaid, item.currency)}
                  </TableCell>
                  <TableCell>
                    <Badge variant={getStatusBadge(item.status)}>
                      {item.status.charAt(0).toUpperCase() + item.status.slice(1)}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <span className="text-xs">
                      {formatDate(item.periodStart)} - {formatDate(item.periodEnd)}
                    </span>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex gap-2 justify-end">
                      {item.receiptUrl && (
                        <Button 
                          variant="ghost" 
                          size="icon" 
                          onClick={() => window.open(item.receiptUrl!, '_blank')}
                          title="View receipt"
                        >
                          <ExternalLink className="h-4 w-4" />
                        </Button>
                      )}
                      {item.pdfUrl && (
                        <Button 
                          variant="ghost" 
                          size="icon" 
                          onClick={() => window.open(item.pdfUrl!, '_blank')}
                          title="Download PDF"
                        >
                          <FileText className="h-4 w-4" />
                        </Button>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        ) : (
          <div className="text-center py-6 text-muted-foreground">
            No billing history found
          </div>
        )}
      </CollapsibleContent>
    </Collapsible>
  );
}