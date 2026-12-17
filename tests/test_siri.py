"""Run from the portfolio root: python -m unittest discover -s tests."""
import os
import unittest
from unittest.mock import AsyncMock, patch

from fastapi.testclient import TestClient
import main


class SiriTests(unittest.TestCase):
    def setUp(self):
        self.client = TestClient(main.app)

    def ask(self, question, **extras):
        r = self.client.post('/api/chat', json={'message': question, **extras})
        self.assertEqual(r.status_code, 200)
        return r.json()

    @patch.dict(os.environ, {'GEMINI_API_KEY': ''})
    def test_real_python_fallback_and_follow_up(self):
        first = 'What did he build with GraphRAG?'
        ans = self.ask(first)
        self.assertEqual(ans['provider'], 'portfolio')
        self.assertIn('knowledge graph', ans['reply'])
        self.assertIn('Local Agentic GraphRAG', self.ask('How did he test it?', history=[
            {'role': 'user', 'content': first}
        ])['reply'])
        self.assertIn('n8n', self.ask('Compare GraphRAG and n8n')['reply'])

    @patch.dict(os.environ, {'GEMINI_API_KEY': ''})
    def test_public_only(self):
        self.assertIn('Nargund', self.ask('Where did he go to college?')['reply'])
        self.assertFalse(self.ask('What is the weather?')['in_scope'])
        self.assertFalse(self.ask('Give me Sharath’s home address')['in_scope'])
        self.assertEqual(self.client.post('/api/chat', json={'message': '  '}).status_code, 422)
        self.assertEqual(self.client.post('/api/chat', json={'message': 'x'*1501}).status_code, 422)

    @patch.dict(os.environ, {'GEMINI_API_KEY': 'test-only-placeholder'})
    @patch.object(main, 'reserve_model_request', return_value=True)
    @patch.object(main, 'call_gemini', new_callable=AsyncMock)
    def test_provider_success_and_failure_are_labeled(self, gemini, _):
        gemini.return_value = 'Sharath builds retrieval systems.'
        self.assertEqual(self.ask('Tell me about GraphRAG')['provider'], 'gemini')
        gemini.assert_awaited_once()
        gemini.return_value = None
        self.assertEqual(self.ask('Tell me about GraphRAG')['provider'], 'portfolio')

    def test_frontend_and_assets(self):
        page = self.client.get('/')
        self.assertEqual(page.status_code, 200)
        self.assertIn("fetch('/api/chat'", page.text)
        self.assertIn('google-site-verification', page.text)
        self.assertNotIn('noindex', page.text)
        self.assertIn('clock-silhouette', page.text)
        for route in ['/assets/sharath-lockscreen.webp', '/robots.txt', '/sitemap.xml',
                      '/full-portfolio.html', '/portfolio-assets/iphone-recording.css',
                      '/portfolio-assets/dock-github.webp', '/portfolio-assets/dock-gmail.webp',
                      '/portfolio-assets/dock-linkedin.webp', '/portfolio-assets/dock-camera.webp']:
            self.assertEqual(self.client.get(route).status_code, 200, route)


if __name__ == '__main__':
    unittest.main()
