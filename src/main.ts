import { bootstrapApplication } from '@angular/platform-browser';
import { AppComponent } from './app/app.component';
import { IndexedDbStorageService } from './app/services/indexeddb-storage.service';
import { StorageService } from './app/services/storage.service';

bootstrapApplication(AppComponent, {
  providers: [
    // Where the board is kept. To move to the AWS backend later, change only this line.
    { provide: StorageService, useClass: IndexedDbStorageService },
  ],
}).catch((err) => console.error(err));
