import { fireEvent, render, screen } from '@testing-library/react';
import { StatusBadge } from '@/components/StatusBadge';
import { GenerateForm } from '@/components/GenerateForm';

describe('StatusBadge', () => {
  it('renders formatted status text', () => {
    render(<StatusBadge status="PENDING_APPROVAL" />);
    expect(screen.getByText('PENDING APPROVAL')).toBeInTheDocument();
  });

  it('renders PUBLISHED status', () => {
    render(<StatusBadge status="PUBLISHED" />);
    expect(screen.getByText('PUBLISHED')).toBeInTheDocument();
  });
});

describe('GenerateForm', () => {
  it('submits form values when filled', () => {
    const handleSubmit = jest.fn();
    render(<GenerateForm onSubmit={handleSubmit} />);

    fireEvent.change(screen.getByLabelText(/Business Name/i), {
      target: { value: 'Acme Coffee' },
    });
    fireEvent.change(screen.getByLabelText(/Industry/i), {
      target: { value: 'Food & Beverage' },
    });
    fireEvent.change(screen.getByLabelText(/Topic/i), {
      target: { value: 'Autumn espresso' },
    });
    fireEvent.change(screen.getByLabelText(/Target Audience/i), {
      target: { value: 'Coffee lovers' },
    });

    fireEvent.click(screen.getByRole('button', { name: /Generate Content/i }));

    expect(handleSubmit).toHaveBeenCalledTimes(1);
    expect(handleSubmit).toHaveBeenCalledWith(
      expect.objectContaining({
        businessName: 'Acme Coffee',
        industry: 'Food & Beverage',
        topic: 'Autumn espresso',
        targetAudience: 'Coffee lovers',
        platform: 'INSTAGRAM',
      }),
    );
  });
});
