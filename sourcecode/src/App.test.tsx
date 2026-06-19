import { render, screen } from '@testing-library/react';
import App from './App';
import { APP_NAME, APP_TAGLINE } from './constants';

describe('App bootstrap', () => {
  it('renders the main application shell', () => {
    render(<App />);
    expect(screen.getByTestId('app-shell')).toBeInTheDocument();
  });

  it('shows project title and tagline on the home page', () => {
    render(<App />);
    expect(screen.getByRole('heading', { level: 1, name: APP_NAME })).toBeInTheDocument();
    expect(screen.getByText(APP_TAGLINE)).toBeInTheDocument();
  });

  it('shows the main hero placeholder section', () => {
    render(<App />);
    expect(screen.getByLabelText('主界面占位')).toBeInTheDocument();
    expect(screen.getByText(/主界面布局将在下一步实现/)).toBeInTheDocument();
  });
});
