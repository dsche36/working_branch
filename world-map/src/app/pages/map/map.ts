import {
  Component,
  OnInit,
  AfterViewInit,
  Inject,
  PLATFORM_ID
} from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { WorldBankService, CountryInfo } from '../../services/world-bank';
import { ChangeDetectorRef } from '@angular/core';

@Component({
  selector: 'app-map',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './map.html',
  styleUrl: './map.scss'
})
export class Map implements OnInit, AfterViewInit {
  countryInfo: CountryInfo | null = null;
  private activeEl: SVGElement | null = null;

  constructor(
    private wb: WorldBankService,
    @Inject(PLATFORM_ID) private platformId: Object,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.loadCountry('IN'); // Default load for Part C
  }

  ngAfterViewInit(): void {
    if (!isPlatformBrowser(this.platformId)) return;

    const obj = document.getElementById('worldMap') as HTMLObjectElement | null;
    if (!obj) return;

    obj.addEventListener('load', () => {
      const svgDoc = obj.contentDocument;
      if (!svgDoc) {
        console.warn('SVG contentDocument not found');
        return;
      }

      const allWithId = svgDoc.querySelectorAll<SVGElement>('[id]');
      console.log(`Found ${allWithId.length} elements with IDs`);

      allWithId.forEach((el) => {
        el.classList.add('country');

        el.addEventListener('click', () => {
          const iso2 = this.extractIso2(el);
          console.log('Clicked:', el.id, '→ ISO2:', iso2);
          if (!iso2) {
            console.warn('No ISO2 code resolved for:', el.id);
            return;
          }

          this.highlight(el);
          this.loadCountry(iso2);
        });
      });

      const style = svgDoc.createElementNS('http://www.w3.org/2000/svg', 'style');
      style.textContent = `
        .country { cursor: pointer; transition: fill 120ms ease, opacity 120ms ease; }
        .country:hover { opacity: 0.8; }
        .country.active { outline: 2px solid #1976d2; outline-offset: 2px; }
      `;
      svgDoc.documentElement.appendChild(style);
    });
  }

loadCountry(iso2: string) {
  const code = iso2.trim().toUpperCase();
  this.wb.getCountryByIso2(code).subscribe((info) => {
    if (!info) {
      console.warn('No country info returned for:', code);
      this.countryInfo = {
        name: 'Unknown',
        capital: 'N/A',
        region: 'N/A',
        incomeLevel: 'N/A',
        iso2Code: code,
        lendingType: 'N/A'
      };
    } else {
      console.log('Country info:', info);
      this.countryInfo = { ...info }; // force change detection
    }
    this.cdr.detectChanges(); //this will force Angular to re-render
  });
}

  private extractIso2(el: SVGElement): string | null {
    const dataIso = el.getAttribute('data-iso2');
    if (dataIso && dataIso.length === 2) {
      console.log('Resolved from data-iso2:', dataIso);
      return dataIso.toUpperCase();
    }

    const rawId = el.id?.trim();
    if (rawId) {
      console.log('Raw ID:', rawId);
      const firstPart = rawId.split('-')[0];
      if (firstPart.length === 2) {
        console.log('Resolved from ID firstPart:', firstPart);
        return firstPart.toUpperCase();
      }
      if (/^[a-z]{2}$/i.test(rawId)) {
        console.log('Resolved from ID pattern:', rawId);
        return rawId.toUpperCase();
      }

      const guess = rawId.slice(0, 2).toUpperCase();
      if (/^[A-Z]{2}$/.test(guess)) {
        console.log('Resolved from ID fallback guess:', guess);
        return guess;
      }
    }

    const nameAttr = el.getAttribute('name');
    if (nameAttr) {
      console.log('Name attribute:', nameAttr);
      const nameMap: Record<string, string> = {
        'Wake Island': 'UM',
        'India': 'IN',
        'United States': 'US',
        // Add more mappings as needed
      };
      if (nameMap[nameAttr]) {
        console.log('Resolved from nameMap:', nameMap[nameAttr]);
        return nameMap[nameAttr];
      }
    }

    console.warn('Could not resolve ISO2 for element:', el);
    return null;
  }

  private highlight(el: SVGElement) {
    if (this.activeEl && this.activeEl !== el) {
      this.activeEl.classList.remove('active');
    }
    this.activeEl = el;
    this.activeEl.classList.add('active');
  }
}